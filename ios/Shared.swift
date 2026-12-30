import ActivityKit
import AppIntents
import SwiftUI

/// What the lock screen shows during a workout. Used by the app and by the lock screen panel.
struct WorkoutAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var name: String
        var ex: String
        var set: String
        var more: String
        var restStart: Date?
        var restEnd: Date?
    }
    var start: Date
}

/// The buttons on the panel. 0 means skip. iOS runs these inside the app.
@MainActor enum RestHook { static var run: ((Int) -> Void)? }

struct RestIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Change rest"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Seconds") var seconds: Int
    init() {}
    init(_ s: Int) { seconds = s }
    func perform() async throws -> some IntentResult {
        let s = seconds
        await MainActor.run { RestHook.run?(s) }
        return .result()
    }
}

extension Color {
    static let navy = Color(red: 11/255, green: 31/255, blue: 68/255)
    static let mint1 = Color(red: 98/255, green: 211/255, blue: 167/255)
}

/// The two door panels, drawn from the same shapes as everywhere else.
struct Door: View {
    var size: CGFloat
    private struct Past: Shape { func path(in r: CGRect) -> Path { let k = r.width/100; var p = Path(); p.move(to: .init(x: 46*k, y: 8*k)); p.addLine(to: .init(x: 46*k, y: 80*k)); p.addLine(to: .init(x: 22*k, y: 80*k)); p.addLine(to: .init(x: 22*k, y: 32*k)); p.addArc(center: .init(x: 46*k, y: 32*k), radius: 24*k, startAngle: .degrees(180), endAngle: .degrees(270), clockwise: false); p.closeSubpath(); return p } }
    private struct Ahead: Shape { func path(in r: CGRect) -> Path { let k = r.width/100; var p = Path(); p.move(to: .init(x: 54*k, y: 20*k)); p.addLine(to: .init(x: 78*k, y: 20*k)); p.addLine(to: .init(x: 78*k, y: 68*k)); p.addArc(center: .init(x: 54*k, y: 68*k), radius: 24*k, startAngle: .degrees(0), endAngle: .degrees(90), clockwise: false); p.closeSubpath(); return p } }
    var body: some View { ZStack { Past().fill(.white); Ahead().fill(Color.mint1) }.frame(width: size, height: size) }
}

struct RestButton: View {
    var text: String; var seconds: Int; var main = false
    var body: some View {
        Button(intent: RestIntent(seconds)) {
            Text(text).font(.system(size: 16, weight: .bold)).frame(maxWidth: .infinity).frame(height: 40)
                .foregroundStyle(main ? Color.navy : .white)
                .background(main ? Color.mint1 : Color.white.opacity(0.14), in: Capsule())
        }.buttonStyle(.plain)
    }
}

/// The panel on the lock screen.
struct LockPanel: View {
    var start: Date
    var s: WorkoutAttributes.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 6) {
                Door(size: 22)
                Text(s.name).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                Spacer(minLength: 8)
                Text(start, style: .timer).font(.system(size: 15, weight: .medium)).monospacedDigit().multilineTextAlignment(.trailing).frame(maxWidth: 74, alignment: .trailing).opacity(0.75)
            }
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(s.ex.isEmpty ? "All sets done" : s.ex).font(.system(size: 19, weight: .bold)).lineLimit(1).minimumScaleFactor(0.75)
                    if !s.set.isEmpty { Text(s.more.isEmpty ? s.set : s.set + ", " + s.more).font(.system(size: 15)).opacity(0.8).lineLimit(1) }
                }
                Spacer(minLength: 4)
                if let a = s.restStart, let b = s.restEnd, b > a {
                    Text(timerInterval: a...b, countsDown: true).font(.system(size: 40, weight: .heavy)).monospacedDigit().multilineTextAlignment(.trailing).frame(width: 112, alignment: .trailing).foregroundStyle(Color.mint1)
                }
            }
            if let a = s.restStart, let b = s.restEnd, b > a {
                ProgressView(timerInterval: a...b, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }.tint(Color.mint1)
                HStack(spacing: 8) { RestButton(text: "−15", seconds: -15); RestButton(text: "+15", seconds: 15); RestButton(text: "Skip", seconds: 0, main: true) }
            }
        }
        .foregroundStyle(.white).padding(16)
    }
}
