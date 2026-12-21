import UIKit
import Capacitor

/// Підключає власний плагін BudgetNative до мосту Capacitor.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BudgetNativePlugin())
    }
}
