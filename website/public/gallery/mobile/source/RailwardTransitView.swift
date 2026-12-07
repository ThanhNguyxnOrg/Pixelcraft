import SwiftUI

/// Railward Transit — Dynamic Type AX3 Reflow (SwiftUI · iOS)
/// Switches cleanly from horizontal rows to vertical stacks at Accessibility sizes
/// without clipping departure times, fare labels, or platform indicators.
struct RailwardTransitView: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var selectedLine: String = "All"
    private let lines = ["All", "North", "Harbor", "Airport"]

    private let departures: [RailDeparture] = [
        RailDeparture(line: "North", station: "Portland Union", platform: "Track 4", etaMinutes: 4, onTime: true),
        RailDeparture(line: "Harbor", station: "St. Johns Pier", platform: "Track 2", etaMinutes: 9, onTime: true),
        RailDeparture(line: "Airport", station: "PDX Concourse C", platform: "Track 1", etaMinutes: 14, onTime: false),
    ]

    private var visibleDepartures: [RailDeparture] {
        selectedLine == "All" ? departures : departures.filter { $0.line == selectedLine }
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Filter line") {
                    Picker("Transit line", selection: $selectedLine) {
                        ForEach(lines, id: \.self) { line in
                            Text(line).tag(line)
                        }
                    }
                    .pickerStyle(.segmented)
                }

                Section("Upcoming departures") {
                    ForEach(visibleDepartures) { item in
                        ViewThatFits(in: .horizontal) {
                            HStack(alignment: .firstTextBaseline) {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(item.station)
                                        .font(.headline)
                                    Text("\(item.line) · \(item.platform)")
                                        .font(.subheadline)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                statusLabel(for: item)
                            }
                            VStack(alignment: .leading, spacing: 6) {
                                Text(item.station)
                                    .font(.headline)
                                Text("\(item.line) · \(item.platform)")
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                statusLabel(for: item)
                            }
                        }
                        .padding(.vertical, 4)
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            .navigationTitle("Railward")
            .animation(reduceMotion ? nil : .easeOut(duration: 0.18), value: selectedLine)
        }
    }

    private func statusLabel(for item: RailDeparture) -> some View {
        Text(item.onTime ? "In \(item.etaMinutes) min · On time" : "In \(item.etaMinutes) min · +3m delay")
            .font(.subheadline.weight(.semibold))
            .monospacedDigit()
            .foregroundStyle(item.onTime ? Color.accentColor : Color.orange)
    }
}

struct RailDeparture: Identifiable {
    let id = UUID()
    let line: String
    let station: String
    let platform: String
    let etaMinutes: Int
    let onTime: Bool
}
