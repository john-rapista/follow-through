import ActivityKit
import AudioToolbox
import AVFoundation
import Foundation
import UIKit
import UserNotifications

/// Runs the rest between sets: the lock screen panel, the alarm and the notification.
/// The alarm plays over music and with the ringer off. A silent track keeps the app awake until then.
@MainActor final class Workout: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Workout()
    /// tells the page when rest was changed from the lock screen
    var tellPage: ((String) -> Void)?
    private var activity: Activity<WorkoutAttributes>?
    private var state: WorkoutAttributes.ContentState?
    private var start = Date()
    private var quiet: AVAudioPlayer?, alarm: AVAudioPlayer?
    private var clock: Task<Void, Never>?
    private var pageKnows = true

    override init() {
        super.init()
        UNUserNotificationCenter.current().delegate = self
        RestHook.run = { Workout.shared.change($0) }
        if let a = Activity<WorkoutAttributes>.activities.first { activity = a; state = a.content.state; start = a.attributes.start }
    }

    // MARK: from the page

    func page(_ m: [String: Any]) {
        guard let w = m["workout"] as? [String: Any] else { return finish() }
        func str(_ k: String) -> String { w[k] as? String ?? "" }
        func date(_ v: Any?) -> Date? { (v as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue / 1000) } }
        start = date(w["start"]) ?? start
        var s = WorkoutAttributes.ContentState(name: str("name"), ex: str("ex"), set: str("set"), more: str("more"))
        if let r = w["rest"] as? [String: Any], let end = date(r["end"]), end > Date() {
            s.restEnd = end; s.restStart = end.addingTimeInterval(-max(1, (r["total"] as? NSNumber)?.doubleValue ?? 60))
        }
        let moved = abs((s.restEnd ?? .distantPast).timeIntervalSince(state?.restEnd ?? .distantPast)) > 0.5
        state = s
        if moved { s.restEnd == nil ? silence() : ring(at: s.restEnd!) }
        show()
    }

    func finish() {
        silence(); state = nil; activity = nil
        Task { for a in Activity<WorkoutAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
    }

    // MARK: from the lock screen

    func change(_ sec: Int) {
        guard var s = state, let end = s.restEnd else { return }
        if sec == 0 { s.restEnd = nil; s.restStart = nil } else {
            let e = end.addingTimeInterval(Double(sec))
            if e <= Date().addingTimeInterval(1) { s.restEnd = nil; s.restStart = nil } else { s.restEnd = e; if sec > 0 { s.restStart = s.restStart?.addingTimeInterval(0) } }
        }
        state = s
        if let e = s.restEnd { ring(at: e) } else { silence() }
        show(); pageKnows = false; sync()
    }

    /// The page sleeps while the phone is locked, so it is told again when the app comes back.
    func sync() {
        guard !pageKnows, UIApplication.shared.applicationState == .active else { return }
        pageKnows = true
        tellPage?("window.janusRest&&janusRest(\(state?.restEnd.map { String(Int($0.timeIntervalSince1970 * 1000)) } ?? "0"))")
    }

    // MARK: the panel

    private func show() {
        guard let s = state else { return }
        let c = ActivityContent(state: s, staleDate: nil)
        if let a = activity, a.activityState == .active { Task { await a.update(c) }; return }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        activity = try? Activity.request(attributes: WorkoutAttributes(start: start), content: c, pushType: nil)
    }

    // MARK: the alarm

    private func ring(at end: Date) {
        silence()
        let sec = end.timeIntervalSinceNow
        guard sec > 0.2 else { return }
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        note(in: sec, sound: true)
        let ses = AVAudioSession.sharedInstance()
        try? ses.setCategory(.playback, options: [.mixWithOthers]); try? ses.setActive(true)
        quiet = try? AVAudioPlayer(data: Self.nothing); quiet?.numberOfLoops = -1; quiet?.play()
        if let u = Bundle.main.url(forResource: "alarm", withExtension: "wav") { alarm = try? AVAudioPlayer(contentsOf: u); alarm?.volume = 1; alarm?.prepareToPlay() }
        clock = Task { [weak self] in
            try? await Task.sleep(for: .seconds(max(0, end.timeIntervalSinceNow - 0.9)))
            guard !Task.isCancelled, let self else { return }
            // still awake, so the alarm will sound by itself and the notification can stay quiet
            if self.quiet?.isPlaying == true, self.alarm != nil { self.note(in: max(0.2, end.timeIntervalSinceNow), sound: false) }
            try? await Task.sleep(for: .seconds(max(0, end.timeIntervalSinceNow)))
            guard !Task.isCancelled else { return }
            try? ses.setCategory(.playback, options: [.mixWithOthers, .duckOthers])
            self.alarm?.play()
            AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
            if var s = self.state { s.restEnd = nil; s.restStart = nil; self.state = s; self.show() }
            try? await Task.sleep(for: .seconds(4))
            guard !Task.isCancelled else { return }
            self.rest()
        }
    }

    private func rest() {
        quiet?.stop(); alarm?.stop(); quiet = nil; alarm = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func silence() {
        clock?.cancel(); clock = nil
        if quiet != nil || alarm != nil { rest() }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ["rest"])
    }

    private func note(in sec: Double, sound: Bool) {
        let n = UNMutableNotificationContent(); n.title = "Rest is over"
        if let s = state, !s.ex.isEmpty { n.body = s.ex + ", " + s.set.lowercased() }
        if sound { n.sound = UNNotificationSound(named: .init("alarm.wav")) }
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "rest", content: n, trigger: UNTimeIntervalNotificationTrigger(timeInterval: sec, repeats: false)))
    }

    nonisolated func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { n.request.identifier == "rest" ? [] : [.banner, .list, .sound] }
    nonisolated func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        guard r.notification.request.identifier != "rest", let path = r.notification.request.content.userInfo["url"] as? String else { return }
        await MainActor.run { Reminders.tapped(path) }
    }

    /// one second of silence
    private static let nothing: Data = {
        var d = Data(); func u32(_ v: UInt32) { withUnsafeBytes(of: v.littleEndian) { d.append(contentsOf: $0) } }; func u16(_ v: UInt16) { withUnsafeBytes(of: v.littleEndian) { d.append(contentsOf: $0) } }
        let n: UInt32 = 22050 * 2
        d.append(contentsOf: Array("RIFF".utf8)); u32(36 + n); d.append(contentsOf: Array("WAVEfmt ".utf8)); u32(16); u16(1); u16(1); u32(22050); u32(44100); u16(2); u16(16); d.append(contentsOf: Array("data".utf8)); u32(n); d.append(Data(count: Int(n)))
        return d
    }()
}
