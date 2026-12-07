package org.pixelcraft.gallery.metroline

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

data class DepartureRow(
    val line: String,
    val destination: String,
    val platform: String,
    val minutes: Int,
)

/**
 * MetroLine Pass & Watch — Jetpack Compose Material 3 Expressive (Android 16)
 * Edge-to-edge WindowInsets.safeDrawing, sp-scaled typography, merged accessibility semantics,
 * and zero hardcoded hex literals.
 */
@Composable
fun MetroLinePassScreen(
    passBalanceUsd: String = "$42.50",
    onTopUpPass: () -> Unit = {},
) {
    var autoReloadEnabled by remember { mutableStateOf(true) }
    val departures = remember {
        listOf(
            DepartureRow("Red Line", "Union Station", "Track 2", 3),
            DepartureRow("Blue Express", "Airport Terminal B", "Track 5", 7),
            DepartureRow("Green Loop", "Harbor Ferry", "Track 1", 11),
        )
    }

    Scaffold(
        modifier = Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing),
        containerColor = MaterialTheme.colorScheme.background,
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 20.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text(
                text = "MetroLine Transit Pass",
                style = MaterialTheme.typography.headlineMedium.copy(fontSize = 26.sp),
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.semantics { heading() },
            )

            Surface(
                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                shape = MaterialTheme.shapes.large,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "NFC PASS BALANCE",
                        style = MaterialTheme.typography.labelMedium.copy(fontSize = 12.sp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        text = passBalanceUsd,
                        style = MaterialTheme.typography.displaySmall.copy(fontSize = 36.sp),
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Text(
                        text = if (autoReloadEnabled) "Auto-reload active at $10.00" else "Manual top-up only",
                        style = MaterialTheme.typography.bodyMedium.copy(fontSize = 14.sp),
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Button(onClick = onTopUpPass) {
                            Text("Add $20.00", fontSize = 14.sp)
                        }
                        Button(onClick = { autoReloadEnabled = !autoReloadEnabled }) {
                            Text(
                                text = if (autoReloadEnabled) "Pause auto-reload" else "Enable auto-reload",
                                fontSize = 14.sp,
                            )
                        }
                    }
                }
            }

            Text(
                text = "Live Platform Departures",
                style = MaterialTheme.typography.titleMedium.copy(fontSize = 18.sp),
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.semantics { heading() },
            )

            departures.forEach { dep ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .semantics(mergeDescendants = true) {}
                        .padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "${dep.line} · ${dep.destination}",
                            style = MaterialTheme.typography.bodyLarge.copy(fontSize = 16.sp),
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = dep.platform,
                            style = MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(
                        text = "${dep.minutes} min",
                        style = MaterialTheme.typography.titleMedium.copy(fontSize = 16.sp),
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            }
        }
    }
}
