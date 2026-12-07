<script setup lang="ts">
import { computed, ref } from "vue";

interface FinishOption {
  id: "anodized-silver" | "bead-black" | "raw-brass";
  label: string;
  priceUsd: number;
  leadTime: string;
}

const finishes: FinishOption[] = [
  { id: "anodized-silver", label: "Anodized Silver", priceUsd: 2450, leadTime: "Ships in 5 business days" },
  { id: "bead-black", label: "Bead-Blasted Black", priceUsd: 2450, leadTime: "Ships in 5 business days" },
  { id: "raw-brass", label: "Machined Brass Platter", priceUsd: 2890, leadTime: "Built to order · 2 weeks" },
];

const selectedId = ref<FinishOption["id"]>("anodized-silver");
const addedCount = ref(0);

const activeFinish = computed(
  () => finishes.find((f) => f.id === selectedId.value) ?? finishes[0],
);

function addToCrate() {
  addedCount.value += 1;
}
</script>

<template>
  <main class="sori-flagship" aria-labelledby="sori-title">
    <p class="sori-kicker">SORI AUDIO · DIRECT-DRIVE REFERENCE</p>
    <h1 id="sori-title">Model DD-01 Turntable</h1>
    <p class="sori-spec">
      Coreless brushless motor · 0.02% WRMS wow &amp; flutter · Machined 6061 aluminum plinth.
    </p>

    <fieldset class="sori-finishes">
      <legend>Select plinth finish</legend>
      <button
        v-for="item in finishes"
        :key="item.id"
        type="button"
        :aria-pressed="item.id === selectedId"
        @click="selectedId = item.id"
      >
        {{ item.label }} — ${{ item.priceUsd.toLocaleString("en-US") }}
      </button>
    </fieldset>

    <p class="sori-lead">{{ activeFinish.leadTime }}</p>
    <button type="button" class="sori-cta" @click="addToCrate">
      Reserve {{ activeFinish.label }} (${{ activeFinish.priceUsd.toLocaleString("en-US") }})
    </button>
    <p v-if="addedCount > 0" role="status" aria-live="polite">
      Added {{ addedCount }} unit(s) to your order summary.
    </p>
  </main>
</template>
