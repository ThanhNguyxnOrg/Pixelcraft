<script lang="ts">
  interface RoomRate {
    id: string;
    name: string;
    bath: string;
    nightlyUsd: number;
  }

  const rooms: RoomRate[] = [
    { id: "cedar-suite", name: "Cedar Cliff Suite", bath: "Private hinoki spring", nightlyUsd: 420 },
    { id: "tide-pavilion", name: "Tide Pavilion", bath: "Open-air sea bath", nightlyUsd: 540 },
    { id: "garden-annex", name: "Moss Garden Annex", bath: "Indoor stone tub", nightlyUsd: 340 },
  ];

  let selectedRoomId = $state(rooms[0].id);
  let nights = $state(2);
  let confirmed = $state(false);

  const selectedRoom = $derived(
    rooms.find((r) => r.id === selectedRoomId) ?? rooms[0],
  );
  const totalUsd = $derived(selectedRoom.nightlyUsd * nights);
</script>

<main class="aomori-booking" aria-labelledby="stay-title">
  <p class="kicker">AOMORI THERMAL · TWILIGHT COAST SANCTUARY</p>
  <h1 id="stay-title">Reserve your coastal stay</h1>

  <fieldset>
    <legend>Choose pavilion</legend>
    {#each rooms as room (room.id)}
      <button
        type="button"
        aria-pressed={selectedRoomId === room.id}
        onclick={() => {
          selectedRoomId = room.id;
          confirmed = false;
        }}
      >
        {room.name} · {room.bath} · ${room.nightlyUsd}/night
      </button>
    {/each}
  </fieldset>

  <label for="night-count">Nights ({nights})</label>
  <input id="night-count" type="range" min="1" max="7" bind:value={nights} />

  <p class="summary">
    {selectedRoom.name} for {nights} {nights === 1 ? "night" : "nights"}:
    <strong>${totalUsd.toLocaleString("en-US")}</strong> (taxes and kaiseki breakfast included)
  </p>

  <button type="button" onclick={() => (confirmed = true)}>
    Request reservation for ${totalUsd.toLocaleString("en-US")}
  </button>

  {#if confirmed}
    <p role="status" aria-live="polite">
      Reservation hold created for {selectedRoom.name}. No card charged until check-in.
    </p>
  {/if}
</main>
