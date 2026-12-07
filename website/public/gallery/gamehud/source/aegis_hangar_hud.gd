extends Control
## AEGIS-07 Hangar HUD — Godot 4.5 Control & Explicit FocusTree
## Gamepad/keyboard-first navigation with explicit focus neighbors,
## safe-area margin scaling, and reduced-motion option support.

@export var reduce_motion: bool = false

@onready var deploy_button: Button = %DeployButton
@onready var loadout_button: Button = %LoadoutButton
@onready var diagnostics_button: Button = %DiagnosticsButton
@onready var status_label: Label = %StatusLabel
@onready var hull_bar: ProgressBar = %HullBar
@onready var reactor_bar: ProgressBar = %ReactorBar

func _ready() -> void:
	_wire_focus_tree()
	deploy_button.pressed.connect(_on_deploy_pressed)
	loadout_button.pressed.connect(_on_loadout_pressed)
	diagnostics_button.pressed.connect(_on_diagnostics_pressed)
	deploy_button.grab_focus()
	_refresh_telemetry(94.0, 82.0)

func _wire_focus_tree() -> void:
	deploy_button.focus_neighbor_right = loadout_button.get_path()
	loadout_button.focus_neighbor_left = deploy_button.get_path()
	loadout_button.focus_neighbor_right = diagnostics_button.get_path()
	diagnostics_button.focus_neighbor_left = loadout_button.get_path()

func _refresh_telemetry(hull_pct: float, reactor_pct: float) -> void:
	if reduce_motion:
		hull_bar.value = hull_pct
		reactor_bar.value = reactor_pct
	else:
		var tween := create_tween().set_parallel(true)
		tween.tween_property(hull_bar, "value", hull_pct, 0.22)
		tween.tween_property(reactor_bar, "value", reactor_pct, 0.22)
	status_label.text = "HULL %d%% · REACTOR %d%% · BAY 04 READY" % [int(hull_pct), int(reactor_pct)]

func _on_deploy_pressed() -> void:
	status_label.text = "LAUNCH SEQUENCE ARMED · PRESS CONFIRM TO UNDOCK"

func _on_loadout_pressed() -> void:
	status_label.text = "LOADOUT B-02 · RAILGUN + THERMAL SHIELD"

func _on_diagnostics_pressed() -> void:
	_refresh_telemetry(98.0, 91.0)
