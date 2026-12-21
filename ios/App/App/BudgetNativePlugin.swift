import Foundation
import Capacitor
import LocalAuthentication
import Security
import UIKit
import WidgetKit

/// Нативні можливості для веб-частини: дані віджета, Keychain, Face ID, вібровідгук.
@objc(BudgetNativePlugin)
public class BudgetNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BudgetNativePlugin"
    public let jsName = "BudgetNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setWidget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "secretGet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "secretSet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "secretDelete", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "biometryType", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise)
    ]

    private let service = "budget.secrets"

    // MARK: Віджет

    @objc func setWidget(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else { return call.reject("json потрібен") }
        guard let defaults = UserDefaults(suiteName: AppGroup.id) else { return call.reject("App Group не налаштовано") }
        defaults.set(json, forKey: AppGroup.summaryKey)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    // MARK: Keychain (токен monobank)

    private func query(_ key: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: key]
    }

    @objc func secretGet(_ call: CAPPluginCall) {
        let key = call.getString("key") ?? ""
        var q = query(key)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: AnyObject?
        let status = SecItemCopyMatching(q as CFDictionary, &out)
        if status == errSecSuccess, let data = out as? Data, let value = String(data: data, encoding: .utf8) {
            call.resolve(["value": value])
        } else {
            call.resolve(["value": ""])
        }
    }

    @objc func secretSet(_ call: CAPPluginCall) {
        let key = call.getString("key") ?? ""
        let value = call.getString("value") ?? ""
        SecItemDelete(query(key) as CFDictionary)
        var q = query(key)
        q[kSecValueData as String] = Data(value.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(q as CFDictionary, nil)
        status == errSecSuccess ? call.resolve() : call.reject("Keychain: \(status)")
    }

    @objc func secretDelete(_ call: CAPPluginCall) {
        SecItemDelete(query(call.getString("key") ?? "") as CFDictionary)
        call.resolve()
    }

    // MARK: Face ID / Touch ID

    @objc func biometryType(_ call: CAPPluginCall) {
        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            return call.resolve(["type": "none"])
        }
        switch ctx.biometryType {
        case .faceID: call.resolve(["type": "faceId"])
        case .touchID: call.resolve(["type": "touchId"])
        default:
            if #available(iOS 17.0, *), ctx.biometryType == .opticID { return call.resolve(["type": "opticId"]) }
            call.resolve(["type": "none"])
        }
    }

    @objc func authenticate(_ call: CAPPluginCall) {
        let ctx = LAContext()
        ctx.localizedCancelTitle = "Скасувати"
        let reason = call.getString("reason") ?? "Відкрити бюджет"
        // deviceOwnerAuthentication: Face ID, а якщо не вийшло, код-пароль iPhone
        ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { ok, error in
            DispatchQueue.main.async {
                ok ? call.resolve() : call.reject(error?.localizedDescription ?? "Скасовано")
            }
        }
    }

    @objc func haptic(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            call.resolve()
        }
    }
}
