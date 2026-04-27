<script setup>
import { onMounted, onBeforeUnmount, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useMachine } from "@xstate/vue";
import { gameMachine } from "../components/gameMachine";
import VirtualKeyboard from "../components/VirtualKeyboard.vue";

const route = useRoute();
const router = useRouter();
const level = Number(route.query.level);

const { snapshot, send } = useMachine(gameMachine);

let timer = null;

function startTimer() {
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    send({ type: "TICK" });
  }, 1000);
}

function stopTimer() {
  if (timer) clearInterval(timer);
}

watch(
  () => snapshot.value.value,
  (newState) => {
    if (newState === "playing") {
      if (!timer) startTimer();
    } else if (newState === "gameOver") {
      stopTimer();
    }
  },
);

function onKeyPress(button) {
  if (button === "{bksp}") {
    send({ type: "BACKSPACE" });
  } else if (button === "{enter}") {
    send({ type: "SUBMIT" });
  } else if (/^\d$/.test(button)) {
    send({ type: "TYPE", char: button });
  }
}

onMounted(() => {
  if (!level) {
    router.push({ name: "home" });
    return;
  }
  // Initialize machine with level
});

onBeforeUnmount(() => {
  stopTimer();
});
</script>

<template>
  <div class="p-6 max-w-md mx-auto text-center">
    <!-- IDLE STATE -->
    <div v-if="snapshot.matches('idle')" class="py-12">
      <h1 class="text-3xl font-bold mb-8">
        {{ $t("game.level", { n: level }) }}
      </h1>

      <button
        @click="send({ type: 'START', level })"
        class="bg-green-500 text-white px-10 py-4 rounded-full text-2xl font-bold hover:bg-green-600 shadow-lg"
      >
        {{ $t("game.start") }}
      </button>
    </div>

    <!-- PLAYING OR GAME OVER STATE -->
    <div v-else>
      <h1 class="text-xl font-semibold mb-4">
        {{ $t("game.time") }}: {{ snapshot.context.timeLeft }}
      </h1>

      <h2 class="text-3xl font-bold my-6">
        {{ snapshot.context.question }}
      </h2>

      <div
        class="text-3xl mb-6 bg-gray-100 p-4 rounded h-20 flex items-center justify-center"
      >
        {{ snapshot.context.userAnswer || "_" }}
      </div>

      <VirtualKeyboard
        :input="snapshot.context.userAnswer"
        @keypress="onKeyPress"
      />

      <div class="mt-6 bg-gray-100 p-4 rounded text-center">
        <p>{{ $t("game.attempts") }}: {{ snapshot.context.attempts }}</p>
        <p class="text-green-600">
          {{ $t("game.correct") }}: {{ snapshot.context.correct }}
        </p>
        <p class="text-red-600">
          {{ $t("game.incorrect") }}: {{ snapshot.context.incorrect }}
        </p>
      </div>

      <div
        v-if="snapshot.matches('gameOver')"
        class="mt-6 bg-gray-100 p-4 rounded text-center"
      >
        <h3 class="mt-2 font-semibold mb-2">{{ $t("game.history") }}</h3>
        <div
          v-for="(item, i) in snapshot.context.history"
          :key="i"
          class="text-sm mb-1 flex justify-center items-center gap-2"
        >
          <span>{{ item.question }}</span>
          <span>{{ item.correct ? "✔️" : "❌" }}</span>
        </div>
      </div>

      <div class="flex justify-center mt-4 gap-x-4">
        <button
          class="bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
          @click="send({ type: 'RESTART' })"
        >
          {{ $t("game.restart") }}
        </button>

        <RouterLink
          :to="{ name: 'home' }"
          class="bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
        >
          {{ $t("game.home") }}
        </RouterLink>
      </div>
    </div>
  </div>
</template>
