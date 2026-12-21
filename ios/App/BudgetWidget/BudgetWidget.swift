import WidgetKit
import SwiftUI

// MARK: - Дані, які записує програма (BudgetNativePlugin.setWidget)

struct Summary: Codable {
    struct Cat: Codable { let n: String; let v: Double; let l: Double }
    struct Portfolio: Codable { let t: Double; let pp: Double; let d: Double }
    let ts: Double
    let day: String      // yyyy-MM-dd, день розрахунку
    let month: String    // yyyy-MM
    let cur: String      // валюта показу
    let hide: Bool       // «Приховати суми» в програмі
    let has: Bool        // чи є з чого рахувати денну суму
    let today: Double    // можна витратити сьогодні
    let rest: Double     // залишок до кінця місяця
    let dim: Int         // днів у місяці
    let exp: Double      // витрати місяця
    let inc: Double
    let budget: Double   // бюджет місяця (ліміти або дохід)
    let lim: Double
    let pend: Int        // операцій чекають огляду
    let top: [Cat]
    let pf: Portfolio?

    static func load() -> Summary? {
        guard let s = UserDefaults(suiteName: WidgetGroup.id)?.string(forKey: "summary"),
              let d = s.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(Summary.self, from: d)
    }

    static let sample = Summary(ts: Date().timeIntervalSince1970 * 1000, day: Day.key(Date()), month: String(Day.key(Date()).prefix(7)),
                                cur: "EUR", hide: false, has: true, today: 42, rest: 640, dim: 31, exp: 860, inc: 2400,
                                budget: 1500, lim: 1500, pend: 3,
                                top: [.init(n: "Продукти", v: 310, l: 400), .init(n: "Кафе", v: 140, l: 150),
                                      .init(n: "Транспорт", v: 90, l: 120), .init(n: "Покупки", v: 75, l: 0)],
                                pf: .init(t: 12480, pp: 8.4, d: 96))
}

enum WidgetGroup {
    static let id: String = (Bundle.main.object(forInfoDictionaryKey: "BudgetAppGroup") as? String) ?? "group.com.example.budget"
}

enum Day {
    static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }
    static func key(_ d: Date) -> String {
        let c = cal.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }
}

// MARK: - Стан на конкретний момент (денна сума перераховується опівночі без відкриття програми)

struct DayState {
    let s: Summary?
    let today: Double?   // nil: треба відкрити програму (новий місяць або немає даних)
    let daysLeft: Int

    init(_ s: Summary?, at date: Date) {
        self.s = s
        guard let s = s, s.has else { today = nil; daysLeft = 0; return }
        let k = Day.key(date)
        let dayNum = Int(k.suffix(2)) ?? 1
        daysLeft = max(1, s.dim - dayNum + 1)
        if k == s.day { today = s.today }
        else if k.prefix(7) == s.month && k > s.day { today = max(0, s.rest) / Double(daysLeft) }
        else { today = nil }
    }
    var spentShare: Double { guard let s = s, s.budget > 0 else { return 0 }; return min(1, s.exp / s.budget) }
}

// MARK: - Форматування

enum Fmt {
    static func money(_ v: Double, _ cur: String, hide: Bool = false, compact: Bool = false) -> String {
        if hide { return "••••" }
        let f = NumberFormatter()
        f.numberStyle = .currency
        f.locale = Locale(identifier: "uk_UA")
        f.currencyCode = cur
        f.maximumFractionDigits = (compact || abs(v) >= 100) ? 0 : 2
        f.minimumFractionDigits = 0
        if compact && abs(v) >= 10_000 {
            let k = (v / 1000).rounded()
            return (f.string(from: NSNumber(value: k)) ?? "\(Int(k))").replacingOccurrences(of: f.currencySymbol, with: "тис. " + f.currencySymbol)
        }
        return f.string(from: NSNumber(value: v)) ?? "\(Int(v)) \(cur)"
    }
    static func pct(_ v: Double) -> String { (v >= 0 ? "+" : "−") + String(format: "%.1f%%", abs(v)).replacingOccurrences(of: ".", with: ",") }
}

// MARK: - Кольори програми

extension Color {
    static let bBg = Color(red: 0x10 / 255, green: 0x13 / 255, blue: 0x19 / 255)
    static let bCard = Color(red: 0x1E / 255, green: 0x24 / 255, blue: 0x2D / 255)
    static let bMute = Color(red: 0x9A / 255, green: 0xA9 / 255, blue: 0xC2 / 255)
    static let bAcc = Color(red: 0xFD / 255, green: 0x2A / 255, blue: 0x2C / 255)
    static let bIn = Color(red: 0x35 / 255, green: 0xC9 / 255, blue: 0x8A / 255)
    static let bOut = Color(red: 0xFF / 255, green: 0x5C / 255, blue: 0x67 / 255)
}

// MARK: - Timeline

struct Entry: TimelineEntry {
    let date: Date
    let st: DayState
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), st: DayState(.sample, at: Date())) }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        let s = Summary.load() ?? (context.isPreview ? .sample : nil)
        completion(Entry(date: Date(), st: DayState(s, at: Date())))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let s = Summary.load()
        let now = Date()
        var entries = [Entry(date: now, st: DayState(s, at: now))]
        var d = Day.cal.startOfDay(for: now)
        for _ in 0..<4 {   // нова денна сума щоночі опівночі
            d = Day.cal.date(byAdding: .day, value: 1, to: d)!
            entries.append(Entry(date: d.addingTimeInterval(1), st: DayState(s, at: d.addingTimeInterval(1))))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

// MARK: - Вигляд

struct Bar: View {
    let share: Double
    var tint: Color = .bAcc
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.14))
                Capsule().fill(share >= 1 ? Color.bOut : tint).frame(width: max(4, g.size.width * min(1, share)))
            }
        }
        .frame(height: 6)
    }
}

struct TodayBlock: View {
    let st: DayState
    var big: CGFloat = 34
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Можна сьогодні").font(.system(size: 13, weight: .medium)).foregroundStyle(Color.bMute)
            if let s = st.s, let t = st.today {
                Text(Fmt.money(max(0, t), s.cur, hide: s.hide))
                    .font(.system(size: big, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)
                    .minimumScaleFactor(0.5).lineLimit(1)
                    .privacySensitive()
                Text(t < 0 ? "Понад норму на \(Fmt.money(-t, s.cur, hide: s.hide))"
                           : "\(Fmt.money(s.rest, s.cur, hide: s.hide, compact: true)) на \(st.daysLeft) дн.")
                    .font(.system(size: 13)).foregroundStyle(t < 0 ? Color.bOut : Color.bMute)
                    .lineLimit(1).minimumScaleFactor(0.8)
                    .privacySensitive()
            } else {
                Text("—").font(.system(size: big, weight: .bold, design: .rounded)).foregroundStyle(.white)
                Text(st.s == nil ? "Відкрий програму" : "Відкрий, щоб оновити")
                    .font(.system(size: 13)).foregroundStyle(Color.bMute).lineLimit(1)
            }
        }
    }
}

struct MonthBlock: View {
    let st: DayState
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                Text("Витрати місяця").font(.system(size: 13, weight: .medium)).foregroundStyle(Color.bMute)
                Spacer(minLength: 4)
                if let s = st.s, s.budget > 0 {
                    Text("з \(Fmt.money(s.budget, s.cur, hide: s.hide, compact: true))")
                        .font(.system(size: 13)).foregroundStyle(Color.bMute).lineLimit(1).privacySensitive()
                }
            }
            Text(st.s.map { Fmt.money($0.exp, $0.cur, hide: $0.hide) } ?? "—")
                .font(.system(size: 20, weight: .semibold, design: .rounded)).foregroundStyle(.white)
                .lineLimit(1).minimumScaleFactor(0.6).privacySensitive()
            Bar(share: st.spentShare)
        }
    }
}

struct PortfolioBlock: View {
    let s: Summary
    let p: Summary.Portfolio
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Портфель").font(.system(size: 13, weight: .medium)).foregroundStyle(Color.bMute)
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(Fmt.money(p.t, s.cur, hide: s.hide, compact: true))
                    .font(.system(size: 20, weight: .semibold, design: .rounded)).foregroundStyle(.white)
                    .lineLimit(1).minimumScaleFactor(0.6).privacySensitive()
                Text(Fmt.pct(p.pp)).font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(p.pp >= 0 ? Color.bIn : Color.bOut).privacySensitive()
            }
        }
    }
}

struct SmallView: View {
    let st: DayState
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            TodayBlock(st: st, big: 32)
            Spacer(minLength: 6)
            Text("Витрачено \(Int((st.spentShare * 100).rounded()))%").font(.system(size: 13)).foregroundStyle(Color.bMute)
                .opacity((st.s?.budget ?? 0) > 0 ? 1 : 0)
            Bar(share: st.spentShare).padding(.top, 4)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "budget://home"))
    }
}

struct AddButton: View {
    var body: some View {
        Link(destination: URL(string: "budget://add")!) {
            Image(systemName: "plus")
                .font(.system(size: 17, weight: .bold))
                .foregroundStyle(.white)
                .frame(width: 36, height: 36)
                .background(Circle().fill(Color.bAcc))
                .accessibilityLabel("Додати витрату")
        }
    }
}

struct MediumView: View {
    let st: DayState
    var body: some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 0) {
                TodayBlock(st: st, big: 34)
                Spacer(minLength: 4)
                AddButton()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            VStack(alignment: .leading, spacing: 10) {
                MonthBlock(st: st)
                if let s = st.s, let p = s.pf { PortfolioBlock(s: s, p: p) }
                else if let s = st.s, s.pend > 0 { pendingLine(s.pend) }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .widgetURL(URL(string: "budget://home"))
    }
}

func pendingLine(_ n: Int) -> some View {
    Link(destination: URL(string: "budget://review")!) {
        HStack(spacing: 6) {
            Circle().fill(Color.bAcc).frame(width: 7, height: 7)
            Text("Огляд: \(n)").font(.system(size: 13, weight: .medium)).foregroundStyle(.white)
        }
    }
}

struct LargeView: View {
    let st: DayState
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top) {
                TodayBlock(st: st, big: 40)
                Spacer()
                AddButton()
            }
            MonthBlock(st: st)
            if let s = st.s, !s.top.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(Array(s.top.prefix(4).enumerated()), id: \.offset) { _, c in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(c.n).font(.system(size: 15, weight: .medium)).foregroundStyle(.white).lineLimit(1)
                                Spacer()
                                Text(c.l > 0 ? "\(Fmt.money(c.v, s.cur, hide: s.hide, compact: true)) з \(Fmt.money(c.l, s.cur, hide: s.hide, compact: true))"
                                             : Fmt.money(c.v, s.cur, hide: s.hide, compact: true))
                                    .font(.system(size: 13)).foregroundStyle(Color.bMute).lineLimit(1).privacySensitive()
                            }
                            if c.l > 0 { Bar(share: c.v / c.l, tint: Color.white.opacity(0.7)) }
                        }
                    }
                }
            }
            Spacer(minLength: 0)
            HStack {
                if let s = st.s, let p = s.pf { PortfolioBlock(s: s, p: p) }
                Spacer()
                if let s = st.s, s.pend > 0 { pendingLine(s.pend) }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "budget://home"))
    }
}

// Екран блокування
struct CircularView: View {
    let st: DayState
    var body: some View {
        Gauge(value: st.spentShare) {
            Text("Бюджет")
        } currentValueLabel: {
            if let s = st.s, let t = st.today, !s.hide {
                Text(short(max(0, t))).privacySensitive()
            } else { Text("—") }
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .widgetURL(URL(string: "budget://add"))
    }
    func short(_ v: Double) -> String { v >= 1000 ? String(format: "%.1fk", v / 1000) : String(Int(v.rounded())) }
}

struct RectView: View {
    let st: DayState
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("Можна сьогодні").font(.system(size: 13, weight: .medium)).widgetAccentable()
            if let s = st.s, let t = st.today {
                Text(Fmt.money(max(0, t), s.cur, hide: s.hide)).font(.system(size: 20, weight: .bold, design: .rounded))
                    .lineLimit(1).minimumScaleFactor(0.6).privacySensitive()
                Text("Витрачено \(Int((st.spentShare * 100).rounded()))% місяця").font(.system(size: 13)).lineLimit(1)
            } else {
                Text("Відкрий програму").font(.system(size: 15))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .widgetURL(URL(string: "budget://home"))
    }
}

struct InlineView: View {
    let st: DayState
    var body: some View {
        if let s = st.s, let t = st.today {
            Text("Сьогодні можна \(Fmt.money(max(0, t), s.cur, hide: s.hide))").privacySensitive()
        } else {
            Text("Бюджет: відкрий програму")
        }
    }
}

struct BudgetWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        switch family {
        case .systemSmall: SmallView(st: entry.st).budgetBackground()
        case .systemMedium: MediumView(st: entry.st).budgetBackground()
        case .systemLarge: LargeView(st: entry.st).budgetBackground()
        case .accessoryCircular: CircularView(st: entry.st).accessoryBackground()
        case .accessoryRectangular: RectView(st: entry.st).accessoryBackground()
        case .accessoryInline: InlineView(st: entry.st)
        default: SmallView(st: entry.st).budgetBackground()
        }
    }
}

extension View {
    @ViewBuilder func budgetBackground() -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(for: .widget) {
                LinearGradient(colors: [Color(red: 0x1E / 255, green: 0x24 / 255, blue: 0x2D / 255), .bBg], startPoint: .top, endPoint: .bottom)
            }
        } else {
            self.padding(16).background(LinearGradient(colors: [.bCard, .bBg], startPoint: .top, endPoint: .bottom))
        }
    }
    @ViewBuilder func accessoryBackground() -> some View {
        if #available(iOS 17.0, *) { self.containerBackground(for: .widget) { Color.clear } }
        else { self }
    }
}

// MARK: - Віджет

struct BudgetWidget: Widget {
    let kind = "BudgetWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            BudgetWidgetView(entry: entry)
        }
        .configurationDisplayName("Бюджет")
        .description("Скільки можна витратити сьогодні, витрати місяця і портфель.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

@main
struct BudgetWidgets: WidgetBundle {
    var body: some Widget { BudgetWidget() }
}
