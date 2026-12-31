import AppIntents
import SwiftUI
import WidgetKit

// MARK: what the page hands over

/// Eight days worked out ahead, so the widgets are right after midnight without opening the app.
struct Snap: Codable {
    var days: [Day]
    var next: [Next]
    struct Day: Codable {
        var d: String
        var msg: String?
        var top: [Item]?
        var mon: String?
        var week: [Bool]?
        var kept: Int?, due: Int?, gn: Int?, gg: Int?
    }
    struct Item: Codable, Identifiable { var id: String; var name: String; var short: String; var n: Int; var g: Int; var on: Bool }
    struct Next: Codable, Hashable { var at: Double; var name: String; var note: String; var sub: String; var day: Bool; var money: Bool; var url: String; var date: Date { Date(timeIntervalSince1970: at / 1000) } }
}

/// The small store the app and its widgets share on this phone.
enum Box {
    static let group = "group.nz.janus.app"
    static var store: UserDefaults? { UserDefaults(suiteName: group) }
    static var shared: Bool { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil }
    /// circles ticked on a widget that the page has not picked up yet: "2027-01-04/gym" to 2, or 0 when unticked
    static var ticks: [String: Int] {
        get { store?.dictionary(forKey: "ticks") as? [String: Int] ?? [:] }
        set { store?.set(newValue, forKey: "ticks") }
    }
    static func key(_ d: Date) -> String { let c = Calendar.current.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
    static func load() -> Snap? {
        guard let s = store?.string(forKey: "snap"), var v = try? JSONDecoder().decode(Snap.self, from: Data(s.utf8)) else { return nil }
        let p = ticks
        for i in v.days.indices {
            for j in (v.days[i].top ?? []).indices {
                let x = v.days[i].top![j]
                guard let t = p[v.days[i].d + "/" + x.id], (t > 0) != x.on else { continue }
                v.days[i].top![j].on = t > 0; v.days[i].top![j].n += t > 0 ? 1 : -1
                if x.n < x.g || t == 0 { v.days[i].kept = (v.days[i].kept ?? 0) + (t > 0 ? 1 : -1) }
                if x.id == "gym" { v.days[i].gn = (v.days[i].gn ?? 0) + (t > 0 ? 1 : -1) }
                let w = Calendar.current.component(.weekday, from: at(v.days[i].d))
                if v.days[i].week?.count == 7 { v.days[i].week![(w + 5) % 7] = v.days[i].top!.contains { $0.on } }
            }
        }
        return v
    }
    static func at(_ s: String) -> Date { let p = s.split(separator: "-").compactMap { Int($0) }; return p.count == 3 ? Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) ?? .now : .now }
}

struct TickIntent: AppIntent {
    static var title: LocalizedStringResource = "Tick a habit"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Habit") var key: String
    @Parameter(title: "Done") var done: Bool
    init() {}
    init(_ k: String, _ d: Bool) { key = k; done = d }
    func perform() async throws -> some IntentResult {
        var t = Box.ticks; t[key] = done ? 2 : 0; Box.ticks = t
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

// MARK: when they change

struct Moment: TimelineEntry { var date: Date; var day: Snap.Day?; var next: [Snap.Next] }

struct Feed: TimelineProvider {
    func placeholder(in c: Context) -> Moment { .sample }
    func getSnapshot(in c: Context, completion f: @escaping (Moment) -> Void) { f(c.isPreview && Box.load()?.days.first?.top == nil ? .sample : make(.now, Box.load())) }
    func getTimeline(in c: Context, completion f: @escaping (Timeline<Moment>) -> Void) {
        let now = Date(), s = Box.load(), cal = Calendar.current
        var t: Set<Date> = [now]
        for i in 1...7 { if let d = cal.date(byAdding: .day, value: i, to: cal.startOfDay(for: now)) { t.insert(d) } }
        for n in s?.next.prefix(12) ?? [] where n.date > now { t.insert(n.date.addingTimeInterval(1)) }
        f(Timeline(entries: t.sorted().map { make($0, s) }, policy: .atEnd))
    }
    private func make(_ d: Date, _ s: Snap?) -> Moment {
        let k = Box.key(d)
        return Moment(date: d, day: s?.days.first { $0.d == k }, next: s?.next.filter { $0.date > d } ?? [])
    }
}

extension Moment {
    static var sample: Moment {
        let c = Calendar.current, n = Date(), z = c.startOfDay(for: n)
        func at(_ h: Double) -> Double { z.addingTimeInterval(h * 3600).timeIntervalSince1970 * 1000 }
        return Moment(date: z.addingTimeInterval(9 * 3600), day: .init(d: Box.key(n), top: [.init(id: "gym", name: "Go to the gym", short: "Gym", n: 3, g: 5, on: true), .init(id: "read", name: "Read for 30 minutes", short: "Read", n: 2, g: 6, on: true), .init(id: "money", name: "Log what I spent", short: "Log spending", n: 4, g: 5, on: false)], mon: Box.key(c.date(byAdding: .day, value: -((c.component(.weekday, from: n) + 5) % 7), to: n)!), week: (0..<7).map { $0 < (c.component(.weekday, from: n) + 5) % 7 }, kept: 9, due: 24, gn: 2, gg: 5),
            next: [.init(at: at(17.5), name: "Gym", note: "2 of 5", sub: "Last time: Pull", day: false, money: false, url: "loaded.html"), .init(at: at(21.5), name: "Read for 30 minutes", note: "2 of 6", sub: "", day: false, money: false, url: "./"), .init(at: at(47), name: "Loan due", note: "$200.00", sub: "", day: true, money: true, url: "money.html")])
    }
}

// MARK: the look

private func pair(_ l: UInt32, _ d: UInt32) -> Color {
    func u(_ h: UInt32) -> UIColor { UIColor(red: CGFloat(h >> 16) / 255, green: CGFloat(h >> 8 & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: 1) }
    return Color(UIColor { $0.userInterfaceStyle == .dark ? u(d) : u(l) })
}
extension Color {
    static let paper = pair(0xffffff, 0x0d1116), text1 = pair(0x10151c, 0xf2f5f8), text2 = pair(0x5c6776, 0x9aa6b4), blue1 = pair(0x1463e0, 0x72abff), onBlue = pair(0xffffff, 0x071326), thin = pair(0xdfe4ea, 0x2b343f)
}
private func f(_ s: CGFloat, _ bold: Bool = false) -> Font { .custom(bold ? "Janus-Bold" : "Janus-Medium", fixedSize: s) }
private func link(_ p: String) -> URL { var c = URLComponents(string: "janus://open")!; c.queryItems = [.init(name: "p", value: p)]; return c.url! }

/// The two door panels, filling as the day gets done: white from above first, then mint from below.
struct DoorFill: View {
    var part: Double; var size: CGFloat; var mono = false
    var body: some View {
        let a = min(1, part * 2), b = max(0, part * 2 - 1), k = size / 100, m = mono ? Color.white : Color.mint1
        ZStack {
            Door.Past().fill(.white).mask(alignment: .top) { Rectangle().frame(height: a > 0 ? (8 + 72 * a) * k : 0) }
            Door.Ahead().fill(m).mask(alignment: .bottom) { Rectangle().frame(height: b > 0 ? (8 + 72 * b) * k : 0) }
            Door.Past().stroke(.white, lineWidth: max(1.2, 2.2 * k)); Door.Ahead().stroke(m, lineWidth: max(1.2, 2.2 * k))
        }.frame(width: size, height: size)
    }
}

struct Note: View { var text: String; var body: some View { Text(text).font(f(16, true)).foregroundStyle(Color.text1).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading) } }
private let stale = "Open Janus to bring this up to date"

struct TickView: View {
    var m: Moment; var wide: Bool
    var body: some View {
        if let t = m.day?.top, !t.isEmpty {
            VStack(spacing: 0) {
                HStack { Text("Today").font(f(15, true)).foregroundStyle(Color.blue1).widgetAccentable(); Spacer(); if wide { Text("\(t.filter(\.on).count) of \(t.count)").font(f(15)).foregroundStyle(Color.text2) } }
                ForEach(t) { x in
                    Button(intent: TickIntent(m.day!.d + "/" + x.id, !x.on)) {
                        HStack(spacing: 9) {
                            Image(systemName: x.on ? "checkmark.circle.fill" : "circle").font(.system(size: 24, weight: x.on ? .medium : .light)).symbolRenderingMode(x.on ? .palette : .monochrome).foregroundStyle(x.on ? Color.onBlue : Color.text2, Color.blue1).widgetAccentable()
                            Text(wide ? x.name : x.short).font(f(16)).foregroundStyle(Color.text1).lineLimit(1).minimumScaleFactor(0.85)
                            Spacer(minLength: 0)
                            if wide { Text("\(x.n) of \(x.g)").font(f(15)).foregroundStyle(Color.text2) }
                        }.frame(maxHeight: .infinity).contentShape(Rectangle())
                    }.buttonStyle(.plain).accessibilityLabel(x.name + (x.on ? ", done" : ", not done"))
                }
            }
        } else { Note(text: m.day?.msg ?? stale) }
    }
}

struct DoorView: View {
    var m: Moment; var wide: Bool
    var body: some View {
        let t = m.day?.top ?? [], n = t.filter(\.on).count, part = t.isEmpty ? (m.day?.kept != nil ? 1 : 0) : Double(n) / Double(t.count), left = t.first { !$0.on }
        if wide {
            HStack(spacing: 14) {
                DoorFill(part: part, size: 128).widgetAccentable()
                VStack(alignment: .leading, spacing: 2) {
                    Text(t.isEmpty ? (m.day?.msg ?? stale) : left == nil ? "All done" : "\(n) of \(t.count) done").font(f(t.isEmpty ? 19 : 25, true))
                    if let l = left { Text("Still to do").font(f(15)).opacity(0.7).padding(.top, 8); Text(l.name).font(f(17)).lineLimit(2) }
                }
                Spacer(minLength: 0)
            }.foregroundStyle(.white)
        } else { DoorFill(part: part, size: 118).widgetAccentable().frame(maxWidth: .infinity, maxHeight: .infinity).accessibilityLabel("\(n) of \(t.count) done") }
    }
}

func when(_ n: Snap.Next, _ now: Date) -> String {
    let c = Calendar.current, d = c.dateComponents([.day], from: c.startOfDay(for: now), to: c.startOfDay(for: n.date)).day ?? 0
    if d == 0 { if n.day { return "Today" }; let h = c.component(.hour, from: n.date), k = c.component(.minute, from: n.date); return "\((h + 11) % 12 + 1)" + (k == 0 ? "" : String(format: ":%02d", k)) + (h < 12 ? " am" : " pm") }
    if d == 1 { return "Tomorrow" }
    let x = DateFormatter(); x.dateFormat = d < 7 ? "EEEE" : "d MMM"; return x.string(from: n.date)
}

struct NextView: View {
    var m: Moment; var wide: Bool
    /// the next three different things, so a week of gym days does not fill the list
    private var once: [Snap.Next] { var seen = Set<String>(); return Array(m.next.filter { seen.insert($0.name).inserted }.prefix(3)) }
    var body: some View {
        if m.next.isEmpty { Note(text: m.day == nil ? stale : "Nothing coming up") }
        else if wide {
            VStack(spacing: 0) {
                ForEach(Array(once.enumerated()), id: \.offset) { i, n in
                    if i > 0 { Rectangle().fill(Color.thin).frame(height: 1) }
                    Link(destination: link(n.url)) {
                        HStack(spacing: 10) {
                            Text(when(n, m.date)).font(f(15)).foregroundStyle(Color.text2).lineLimit(1).minimumScaleFactor(0.8).frame(width: 78, alignment: .leading)
                            Text(n.name).font(f(16)).foregroundStyle(Color.text1).lineLimit(1).minimumScaleFactor(0.85)
                            Spacer(minLength: 0)
                            Text(n.note).font(f(15)).foregroundStyle(Color.text2).lineLimit(1).layoutPriority(1)
                        }.frame(maxHeight: .infinity)
                    }
                }
            }
        } else {
            let n = m.next[0]
            VStack(alignment: .leading, spacing: 2) {
                Text("Next, " + (when(n, m.date) == "Today" ? "today" : when(n, m.date) == "Tomorrow" ? "tomorrow" : when(n, m.date))).font(f(15, true)).foregroundStyle(Color.blue1).lineLimit(1).minimumScaleFactor(0.8).widgetAccentable()
                Spacer(minLength: 4)
                Text(n.name).font(f(24, true)).foregroundStyle(Color.text1).lineLimit(3).minimumScaleFactor(0.7)
                if !n.note.isEmpty { Text(n.note + (n.money ? "" : " this week")).font(f(15)).foregroundStyle(Color.text2).lineLimit(1) }
                if !n.sub.isEmpty { Text(n.sub).font(f(15)).foregroundStyle(Color.text2).lineLimit(1).minimumScaleFactor(0.8) }
            }.frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

struct WeekView: View {
    @Environment(\.widgetRenderingMode) private var mode
    var m: Moment; var wide: Bool
    var body: some View {
        if let d = m.day, let w = d.week, w.count == 7, let mon = d.mon {
            if wide {
                VStack(alignment: .leading, spacing: 0) {
                    HStack { Text("This week").font(f(15, true)).foregroundStyle(Color.blue1).widgetAccentable(); Spacer(); Text("\(d.kept ?? 0) of \(d.due ?? 0) done").font(f(15)).foregroundStyle(Color.text2) }
                    Spacer(minLength: 6)
                    HStack(spacing: 0) {
                        ForEach(0..<7, id: \.self) { i in
                            let x = Calendar.current.date(byAdding: .day, value: i, to: Box.at(mon)) ?? .now, now = Box.key(x) == d.d
                            VStack(spacing: 4) {
                                circle(Calendar.current.component(.day, from: x), w[i], now)
                                Text(["M", "T", "W", "T", "F", "S", "S"][i]).font(f(12)).foregroundStyle(now ? Color.text1 : Color.text2)
                            }
                            if i < 6 { Spacer(minLength: 0) }
                        }
                    }
                    Spacer(minLength: 6)
                    if let n = m.next.first { Text("Next: " + n.name + ", " + when(n, m.date).replacingOccurrences(of: "To", with: "to")).font(f(15)).foregroundStyle(Color.text2).lineLimit(1) }
                }
            } else {
                let n = d.gn ?? 0, g = max(1, d.gg ?? 1)
                VStack(alignment: .leading, spacing: 0) {
                    Text("Gym").font(f(15, true)).foregroundStyle(Color.blue1).widgetAccentable()
                    Spacer(minLength: 0)
                    HStack(alignment: .firstTextBaseline, spacing: 6) { Text("\(n)").font(f(56, true)).foregroundStyle(Color.text1); Text("of \(g)").font(f(17)).foregroundStyle(Color.text2) }
                    HStack(spacing: 6) { ForEach(0..<g, id: \.self) { i in Capsule().fill(i < n ? Color.blue1 : Color.thin).frame(height: 7).widgetAccentable(i < n) } }
                }
            }
        } else { Note(text: m.day?.msg ?? stale) }
    }
    @ViewBuilder private func circle(_ n: Int, _ on: Bool, _ now: Bool) -> some View {
        if on && mode != .fullColor { Image(systemName: "\(n).circle.fill").font(.system(size: 34)).frame(width: 37, height: 37).widgetAccentable() }
        else {
            Text("\(n)").font(f(15)).foregroundStyle(on ? Color.onBlue : now ? Color.text1 : Color.text2).frame(width: 37, height: 37)
                .background { if on { Circle().fill(Color.blue1) } else { Circle().strokeBorder(now ? Color.text1 : Color.thin, lineWidth: now ? 2 : 1.4) } }
        }
    }
}

// MARK: lock screen

struct LockDoor: View {
    var m: Moment
    var body: some View {
        let t = m.day?.top ?? []
        ZStack { AccessoryWidgetBackground(); DoorFill(part: t.isEmpty ? (m.day?.kept != nil ? 1 : 0) : Double(t.filter(\.on).count) / Double(t.count), size: 44, mono: true) }
    }
}
struct LockGym: View {
    var m: Moment
    var body: some View {
        ZStack { AccessoryWidgetBackground(); VStack(spacing: 0) { Text(m.day?.gg == nil ? "–" : "\(m.day?.gn ?? 0)/\(m.day?.gg ?? 0)").font(f(19, true)); Text("Gym").font(f(11)) } }
    }
}
/// Names and amounts of payments never show here, because the lock screen can be seen without unlocking.
struct LockNext: View {
    var m: Moment
    var body: some View {
        if let n = m.next.first {
            VStack(alignment: .leading, spacing: 0) {
                Text((n.money ? "Payment due" : n.name) + ", " + when(n, m.date).replacingOccurrences(of: "To", with: "to")).font(f(16, true)).lineLimit(n.sub.isEmpty ? 2 : 1).minimumScaleFactor(0.8).widgetAccentable()
                if !n.money, !n.note.isEmpty { Text(n.note + " this week").font(f(14)) }
                if !n.money, !n.sub.isEmpty { Text(n.sub).font(f(14)).lineLimit(1) }
            }.frame(maxWidth: .infinity, alignment: .leading)
        } else { Text(m.day == nil ? "Open Janus" : "Nothing coming up").font(f(15)).frame(maxWidth: .infinity, alignment: .leading) }
    }
}

// MARK: the widgets themselves

struct Pick<S: View, M: View, L: View>: View {
    @Environment(\.widgetFamily) private var family
    var small: S; var medium: M; var lock: L; var back = Color.paper; var url: String
    var body: some View {
        Group { switch family { case .systemSmall: small; case .systemMedium: medium; default: lock } }
            .containerBackground(for: .widget) { back }.widgetURL(link(url))
    }
}

struct TickWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "tick", provider: Feed()) { m in Pick(small: TickView(m: m, wide: false), medium: TickView(m: m, wide: true), lock: EmptyView(), url: "./") }
            .configurationDisplayName("Today").description("Tick off today’s three.").supportedFamilies([.systemSmall, .systemMedium])
    }
}
struct DoorWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "door", provider: Feed()) { m in Pick(small: DoorView(m: m, wide: false), medium: DoorView(m: m, wide: true), lock: LockDoor(m: m), back: .navy, url: "./") }
            .configurationDisplayName("The doors").description("Fills up as you finish the day.").supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}
struct NextWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "next", provider: Feed()) { m in Pick(small: NextView(m: m, wide: false), medium: NextView(m: m, wide: true), lock: LockNext(m: m), url: m.next.first?.url ?? "./") }
            .configurationDisplayName("Next up").description("What is coming next in all three.").supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "week", provider: Feed()) { m in Pick(small: WeekView(m: m, wide: false), medium: WeekView(m: m, wide: true), lock: LockGym(m: m), url: "./") }
            .configurationDisplayName("The week").description("Small shows the gym, medium shows your whole week.").supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}

/// Only for checking the look while building.
struct WidgetCheck: View {
    var body: some View {
        let m = Moment.sample
        VStack(spacing: 10) {
            line(TickView(m: m, wide: false), TickView(m: m, wide: true)); line(DoorView(m: m, wide: false), DoorView(m: m, wide: true), .navy)
            line(NextView(m: m, wide: false), NextView(m: m, wide: true)); line(WeekView(m: m, wide: false), WeekView(m: m, wide: true))
            HStack(spacing: 24) { LockDoor(m: m).frame(width: 72, height: 72).clipShape(Circle()); LockGym(m: m).frame(width: 72, height: 72).clipShape(Circle()); LockNext(m: m).frame(width: 160, height: 72) }.foregroundStyle(.white).padding(8).background(.black)
        }.scaleEffect(0.78).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.gray).onAppear { NSLog("JANUS group %@", Box.shared ? "shared" : "not shared") }
    }
    private func line<A: View, B: View>(_ a: A, _ b: B, _ c: Color = .paper) -> some View {
        HStack(spacing: 10) {
            a.padding(16).frame(width: 158, height: 158).background(c, in: RoundedRectangle(cornerRadius: 24))
            b.padding(16).frame(width: 338, height: 158).background(c, in: RoundedRectangle(cornerRadius: 24))
        }.fixedSize()
    }
}
