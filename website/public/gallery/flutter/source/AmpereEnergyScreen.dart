import 'dart:ui';
import 'package:flutter/material.dart';

/// Ampere EV & Solar — Adaptive Energy Control (Flutter · Impeller)
/// Preserves system MediaQuery.textScalerOf(context), honors disableAnimationsOf,
/// uses tabular figures, and adapts cleanly between compact and wide viewports.
class AmpereEnergyScreen extends StatefulWidget {
  const AmpereEnergyScreen({super.key});

  @override
  State<AmpereEnergyScreen> createState() => _AmpereEnergyScreenState();
}

class _AmpereEnergyScreenState extends State<AmpereEnergyScreen> {
  double _chargeTargetPercent = 80;
  bool _solarSurplusOnly = true;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Ampere Home Energy'),
        centerTitle: false,
      ),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final isWide = constraints.maxWidth >= 720;
            final telemetry = _TelemetryColumn(
              chargeTarget: _chargeTargetPercent,
              solarOnly: _solarSurplusOnly,
            );
            final controls = _ChargeControls(
              chargeTarget: _chargeTargetPercent,
              solarOnly: _solarSurplusOnly,
              reduceMotion: reduceMotion,
              onTargetChanged: (v) => setState(() => _chargeTargetPercent = v),
              onSolarToggled: (v) => setState(() => _solarSurplusOnly = v),
            );

            return SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: isWide
                  ? Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(flex: 6, child: telemetry),
                        const SizedBox(width: 24),
                        Expanded(flex: 5, child: controls),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        telemetry,
                        const SizedBox(height: 20),
                        controls,
                      ],
                    ),
            );
          },
        ),
      ),
      backgroundColor: colors.surface,
    );
  }
}

class _TelemetryColumn extends StatelessWidget {
  const _TelemetryColumn({
    required this.chargeTarget,
    required this.solarOnly,
  });

  final double chargeTarget;
  final bool solarOnly;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final colors = Theme.of(context).colorScheme;
    const tabular = [FontFeature.tabularFigures()];

    return Semantics(
      container: true,
      label: 'Live solar generation and vehicle battery summary',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('SOLAR GENERATION', style: textTheme.labelMedium),
          const SizedBox(height: 6),
          Text(
            '6.4 kW',
            style: textTheme.displaySmall?.copyWith(fontFeatures: tabular),
          ),
          const SizedBox(height: 4),
          Text(
            solarOnly
                ? 'Routing 4.1 kW surplus directly to EV bay'
                : 'Blending solar + off-peak grid to reach ${chargeTarget.round()}%',
            style: textTheme.bodyMedium?.copyWith(color: colors.onSurfaceVariant),
          ),
          const Divider(height: 32),
          _MetricRow(label: 'Vehicle battery', value: '64% · 218 mi'),
          _MetricRow(label: 'Home load', value: '1.8 kW'),
          _MetricRow(label: 'Grid export', value: '+0.5 kW'),
        ],
      ),
    );
  }
}

class _MetricRow extends StatelessWidget {
  const _MetricRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(child: Text(label, style: textTheme.bodyMedium)),
          const SizedBox(width: 12),
          Text(
            value,
            style: textTheme.titleSmall?.copyWith(
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class _ChargeControls extends StatelessWidget {
  const _ChargeControls({
    required this.chargeTarget,
    required this.solarOnly,
    required this.reduceMotion,
    required this.onTargetChanged,
    required this.onSolarToggled,
  });

  final double chargeTarget;
  final bool solarOnly;
  final bool reduceMotion;
  final ValueChanged<double> onTargetChanged;
  final ValueChanged<bool> onSolarToggled;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Charge Limit (${chargeTarget.round()}%)', style: textTheme.titleMedium),
        Slider(
          value: chargeTarget,
          min: 50,
          max: 100,
          divisions: 10,
          label: '${chargeTarget.round()}%',
          onChanged: onTargetChanged,
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Charge on solar surplus only'),
          subtitle: const Text('Pauses draw when cloud cover drops output below 1.4 kW'),
          value: solarOnly,
          onChanged: onSolarToggled,
        ),
      ],
    );
  }
}
