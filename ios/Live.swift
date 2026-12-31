import ActivityKit
import SwiftUI
import WidgetKit

@main struct JanusBundle: WidgetBundle { var body: some Widget { TickWidget(); DoorWidget(); NextWidget(); WeekWidget(); JanusLive() } }

struct JanusLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutAttributes.self) { c in
            LockPanel(start: c.attributes.start, s: c.state).activityBackgroundTint(Color.navy).activitySystemActionForegroundColor(.white)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Door(size: 34).padding(.leading, 4) }
                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 1) {
                        Text(c.state.ex.isEmpty ? "All sets done" : c.state.ex).font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.7)
                        Text(c.state.set).font(.system(size: 14)).opacity(0.75).lineLimit(1)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) { clock(c, 22, 66) }
                DynamicIslandExpandedRegion(.bottom) {
                    if c.state.restEnd != nil { HStack(spacing: 8) { RestButton(text: "−15", seconds: -15); RestButton(text: "+15", seconds: 15); RestButton(text: "Skip", seconds: 0, main: true) }.padding(.top, 6) }
                }
            } compactLeading: { Door(size: 22) } compactTrailing: { clock(c, 15, 44) } minimal: { Door(size: 20) }
            .keylineTint(Color.mint1)
        }
    }
    @ViewBuilder func clock(_ c: ActivityViewContext<WorkoutAttributes>, _ size: CGFloat, _ w: CGFloat) -> some View {
        Group {
            if let a = c.state.restStart, let b = c.state.restEnd, b > a { Text(timerInterval: a...b, countsDown: true).foregroundStyle(Color.mint1) }
            else { Text(c.attributes.start, style: .timer) }
        }.font(.system(size: size, weight: .bold)).monospacedDigit().multilineTextAlignment(.trailing).frame(width: w, alignment: .trailing)
    }
}
