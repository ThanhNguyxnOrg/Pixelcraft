import SwiftUI

/// Kestrel Treasury Vault — Multi-Currency Personal Treasury (SwiftUI · iOS 26)
/// Semantic ColorResource tokens, Dynamic Type reflow, Reduce Motion compliance,
/// and paste-friendly IBAN authorization with explicit mid-market fee disclosure.
struct KestrelVaultView: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    @State private var selectedCorridor: FxCorridor = .usdToJpy
    @State private var amountText: String = "2500.00"
    @State private var recipientIban: String = "JP18 MIZU 0019 4820 1134"
    @State private var recipientName: String = "Mizuho Tokyo Custody"
    @State private var authorizationStatus: String?

    private let balances: [CurrencyBalance] = [
        CurrencyBalance(code: "USD", symbol: "$", amount: 148_420.50, share: 48.6),
        CurrencyBalance(code: "EUR", symbol: "€", amount: 74_110.00, share: 26.2),
        CurrencyBalance(code: "JPY", symbol: "¥", amount: 8_920_000, share: 19.1),
        CurrencyBalance(code: "SGD", symbol: "S$", amount: 24_850.00, share: 6.1),
    ]

    private var parsedAmount: Decimal {
        Decimal(string: amountText.replacingOccurrences(of: ",", with: "")) ?? 0
    }

    private var conversionFee: Decimal {
        parsedAmount * Decimal(string: "0.0018")!
    }

    private var payoutAmount: Decimal {
        max(0, parsedAmount - conversionFee) * selectedCorridor.midMarketRate
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    netLiquidityHeader
                    allocationLedger
                    fxCorridorForm
                    if let status = authorizationStatus {
                        Text(status)
                            .font(.footnote.weight(.medium))
                            .foregroundStyle(Color("SwissEmerald"))
                            .accessibilityAddTraits(.isStaticText)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 20)
            }
            .background(Color("VaultCanvas").ignoresSafeArea())
            .navigationTitle("Kestrel Vault")
            .toolbar {
                ToolbarItem(placement: .bottomBar) {
                    Button(action: authorizeWire) {
                        Text("Send \(selectedCorridor.targetSymbol)\(payoutAmount.formatted(.number.precision(.fractionLength(0)))) to \(recipientName)")
                            .font(.body.weight(.semibold))
                            .monospacedDigit()
                            .frame(maxWidth: .infinity, minHeight: 44)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(Color("SwissEmerald"))
                }
            }
            .toolbarBackground(reduceTransparency ? .visible : .automatic, for: .bottomBar)
        }
    }

    private var netLiquidityHeader: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("NET MULTI-CURRENCY LIQUIDITY")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)
            Text("$305,140.80")
                .font(.largeTitle.weight(.bold))
                .monospacedDigit()
                .foregroundStyle(.primary)
            Text("Illustrative balances · Mid-market FX feed · 0.18% explicit fee")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
    }

    private var allocationLedger: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Currency Allocation")
                .font(.headline)
            ForEach(balances) { item in
                ViewThatFits(in: .horizontal) {
                    HStack {
                        Text("\(item.code) · \(item.share.formatted(.number.precision(.fractionLength(1))))%")
                            .font(.subheadline.weight(.medium))
                            .monospacedDigit()
                        Spacer()
                        Text("\(item.symbol)\(item.amount.formatted())")
                            .font(.subheadline.weight(.semibold))
                            .monospacedDigit()
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        Text("\(item.code) · \(item.share.formatted(.number.precision(.fractionLength(1))))%")
                            .font(.subheadline.weight(.medium))
                        Text("\(item.symbol)\(item.amount.formatted())")
                            .font(.subheadline.weight(.semibold))
                            .monospacedDigit()
                    }
                }
                .padding(.vertical, 6)
                .accessibilityElement(children: .combine)
                Divider()
            }
        }
        .padding(16)
        .background(Color("VaultSheet"), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var fxCorridorForm: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("International FX Wire")
                .font(.headline)

            Picker("Corridor", selection: $selectedCorridor) {
                ForEach(FxCorridor.allCases) { corridor in
                    Text(corridor.label).tag(corridor)
                }
            }
            .pickerStyle(.segmented)

            LabeledContent("Send amount (USD)") {
                TextField("2500.00", text: $amountText)
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                    .monospacedDigit()
            }

            // Paste and autofill remain completely unobstructed for IBAN accuracy.
            VStack(alignment: .leading, spacing: 6) {
                Text("Recipient IBAN or account")
                    .font(.footnote.weight(.medium))
                    .foregroundStyle(.secondary)
                TextField("Paste IBAN or SWIFT account", text: $recipientIban)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                    .font(.body.monospaced())
                    .padding(12)
                    .background(Color("VaultRaised"), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
            }

            HStack {
                Text("Locked mid-market rate")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                Spacer()
                Text("1 USD = \(selectedCorridor.midMarketRate.formatted()) \(selectedCorridor.targetCode)")
                    .font(.footnote.weight(.medium))
                    .monospacedDigit()
            }

            HStack {
                Text("Explicit wire fee (0.18%)")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                Spacer()
                Text("$\(conversionFee.formatted(.number.precision(.fractionLength(2))))")
                    .font(.footnote.weight(.medium))
                    .monospacedDigit()
            }
        }
        .padding(16)
        .background(Color("VaultSheet"), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .animation(reduceMotion ? nil : .snappy(duration: 0.22), value: selectedCorridor)
    }

    private func authorizeWire() {
        authorizationStatus = "Wire queued for Face ID confirmation: \(selectedCorridor.targetSymbol)\(payoutAmount.formatted(.number.precision(.fractionLength(0)))) to \(recipientName)."
    }
}

struct CurrencyBalance: Identifiable {
    let id = UUID()
    let code: String
    let symbol: String
    let amount: Decimal
    let share: Double
}

enum FxCorridor: String, CaseIterable, Identifiable {
    case usdToJpy
    case usdToEur
    case usdToSgd

    var id: String { rawValue }

    var label: String {
        switch self {
        case .usdToJpy: return "USD → JPY"
        case .usdToEur: return "USD → EUR"
        case .usdToSgd: return "USD → SGD"
        }
    }

    var targetCode: String {
        switch self {
        case .usdToJpy: return "JPY"
        case .usdToEur: return "EUR"
        case .usdToSgd: return "SGD"
        }
    }

    var targetSymbol: String {
        switch self {
        case .usdToJpy: return "¥"
        case .usdToEur: return "€"
        case .usdToSgd: return "S$"
        }
    }

    var midMarketRate: Decimal {
        switch self {
        case .usdToJpy: return Decimal(string: "151.52")!
        case .usdToEur: return Decimal(string: "0.924")!
        case .usdToSgd: return Decimal(string: "1.341")!
        }
    }
}
