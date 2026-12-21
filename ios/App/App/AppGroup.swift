import Foundation

/// Спільне сховище програми і віджета. Ідентифікатор задається в Build Settings → APP_GROUP_ID.
enum AppGroup {
    static let id: String = (Bundle.main.object(forInfoDictionaryKey: "BudgetAppGroup") as? String) ?? "group.com.example.budget"
    static let summaryKey = "summary"
}
