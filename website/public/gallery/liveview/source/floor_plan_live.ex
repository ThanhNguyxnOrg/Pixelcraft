defmodule OsteriaFerroWeb.FloorPlanLive do
  @moduledoc """
  Osteria Ferro Floor Plan — Elixir · Phoenix LiveView SSR.
  Server-rendered dining room state with real-time table status updates,
  accessible status labels (never color-only), and zero client SPA bloat.
  """
  use OsteriaFerroWeb, :live_view

  @impl true
  def mount(_params, _session, socket) do
    tables = [
      %{id: "T01", seats: 2, zone: "Window", status: :seated, party: "Hollis", mins_elapsed: 34},
      %{id: "T02", seats: 4, zone: "Hearth", status: :open, party: nil, mins_elapsed: 0},
      %{id: "T03", seats: 6, zone: "Courtyard", status: :reserved, party: "Nakamura (19:30)", mins_elapsed: 0},
      %{id: "T04", seats: 4, zone: "Window", status: :check_dropped, party: "Bauer", mins_elapsed: 78}
    ]

    {:ok, assign(socket, tables: tables, selected_zone: "All")}
  end

  @impl true
  def handle_event("filter_zone", %{"zone" => zone}, socket) do
    {:noreply, assign(socket, selected_zone: zone)}
  end

  @impl true
  def handle_event("seat_table", %{"id" => table_id}, socket) do
    updated =
      Enum.map(socket.assigns.tables, fn table ->
        if table.id == table_id and table.status == :open do
          %{table | status: :seated, party: "Walk-in", mins_elapsed: 1}
        else
          table
        end
      end)

    {:noreply, assign(socket, tables: updated)}
  end

  defp status_label(:open), do: "Open"
  defp status_label(:seated), do: "Seated"
  defp status_label(:reserved), do: "Reserved"
  defp status_label(:check_dropped), do: "Check dropped"
end
