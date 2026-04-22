<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { createMachine } from "xstate";
import { useMachine } from "@xstate/vue";
import VirtualKeyboard from "../components/VirtualKeyboard.vue";

// read the route and navigate
const route = useRoute();
const router = useRouter();

// get the level from URL query
const level = Number(route.query.level);

// game data (refs)
const question = ref("");
const correctAnswer = ref(null);
const questionDeck = ref([]);
const timeLeft = ref(60);
const attempts = ref(0);
const correct = ref(0);
const incorrect = ref(0);
const history = ref([]);
const userAnswer = ref("");
let timer = null;
let questionStartTime = 0;

const levels = {
  1: { tables: [1, 2, 10], range: [1, 10] },
  2: { tables: [3, 4, 5], range: [1, 10] },
  3: { tables: [6, 7, 8, 9], range: [1, 10] },
  4: { tables: [6, 7, 8, 11], range: [6, 9] },
  5: { tables: [12, 13], range: [1, 10] },
};

// helper functions
function fillDeck() {
  const lvl = levels[level];
  const newDeck = [];
  lvl.tables.forEach((table) => {
    for (let m = lvl.range[0]; m <= lvl.range[1]; m++) {
      newDeck.push({ text: `${table} x ${m}`, answer: table * m });
    }
  });
  questionDeck.value = newDeck;
}

function generateQuestion() {
  if (questionDeck.value.length === 0) fillDeck();

  const randomIndex = Math.floor(Math.random() * questionDeck.value.length);
  const nextQuestion = questionDeck.value.splice(randomIndex, 1)[0];

  question.value = nextQuestion.text;
  correctAnswer.value = nextQuestion.answer;
  questionStartTime = performance.now();
}

function startTimerLogic() {
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (timeLeft.value > 0) {
      timeLeft.value--;
    } else {
      send({ type: "TIME_UP" });
    }
  }, 1000);
}

// core reset logic to be called on START and RESTART
function initGame() {
  if (timer) clearInterval(timer);
  timeLeft.value = 60;
  attempts.value = 0;
  correct.value = 0;
  incorrect.value = 0;
  history.value = [];
  userAnswer.value = "";
  questionDeck.value = [];
  generateQuestion();
  startTimerLogic();
}

// xstate machine
const gameMachine = createMachine({
  id: "game",
  initial: "idle",
  states: {
    idle: {
      on: { START: "playing" },
    },
    playing: {
      on: {
        TIME_UP: "gameOver",
        RESTART: "playing",
      },
    },
    gameOver: {
      on: { RESTART: "playing" },
    },
  },
});

const { snapshot, send } = useMachine(gameMachine);

// handle the RESTART click manually to ensure it works
function handleRestart() {
  initGame();
  send({ type: "RESTART" });
}

// watch for the very first START
watch(
  () => snapshot.value.value,
  (newState) => {
    if (
      newState === "playing" &&
      attempts.value === 0 &&
      history.value.length === 0
    ) {
      initGame();
    } else if (newState === "gameOver") {
      if (timer) clearInterval(timer);
    }
  },
);

// input handlers
function submitAnswer() {
  if (snapshot.value.value !== "playing" || userAnswer.value === "") return;

  const timeSpent = performance.now() - questionStartTime;
  const isCorrect = Number(userAnswer.value) === correctAnswer.value;

  attempts.value++;
  if (isCorrect) correct.value++;
  else incorrect.value++;

  history.value.push({
    question: question.value,
    correct: isCorrect,
    time: timeSpent,
  });

  userAnswer.value = "";
  generateQuestion();
}

function onKeyPress(button) {
  if (snapshot.value.value !== "playing") return;

  if (button === "{bksp}") {
    userAnswer.value = userAnswer.value.slice(0, -1);
  } else if (button === "{enter}") {
    submitAnswer();
  } else {
    if (/^\d$/.test(button) && userAnswer.value.length < 5) {
      userAnswer.value += button;
    }
  }
}

function handleKeyDown(event) {
  const key = event.key;
  if (/[0-9]/.test(key)) onKeyPress(key);
  else if (key === "Backspace") onKeyPress("{bksp}");
  else if (key === "Enter") onKeyPress("{enter}");
}

onMounted(() => {
  if (!levels[level]) {
    router.push({ name: "home" });
    return;
  }
  window.addEventListener("keydown", handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown);
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="p-6 max-w-md mx-auto text-center">
    <div v-if="snapshot.matches('idle')" class="py-12">
      <h1 class="text-3xl font-bold mb-8">
        {{ $t("game.level", { n: level }) }}
      </h1>

      <button
        @click="send({ type: 'START' })"
        class="bg-green-500 text-white px-10 py-4 rounded-full text-2xl font-bold hover:bg-green-600 shadow-lg"
      >
        {{ $t("game.start") }}
      </button>
    </div>

    <div v-else>
      <h1 class="text-xl font-semibold mb-4">
        {{ $t("game.time") }}: {{ timeLeft }}
      </h1>

      <h2 class="text-3xl font-bold my-6">
        {{ question }}
      </h2>

      <div
        class="text-3xl mb-6 bg-gray-100 p-4 rounded h-20 flex items-center justify-center"
      >
        {{ userAnswer || "_" }}
      </div>

      <VirtualKeyboard :input="userAnswer" @keypress="onKeyPress" />

      <div class="mt-6 bg-gray-100 p-4 rounded text-center">
        <p>{{ $t("game.attempts") }}: {{ attempts }}</p>
        <p class="text-green-600">{{ $t("game.correct") }}: {{ correct }}</p>
        <p class="text-red-600">{{ $t("game.incorrect") }}: {{ incorrect }}</p>
      </div>

      <div
        v-if="snapshot.matches('gameOver')"
        class="mt-6 bg-gray-100 p-4 rounded text-center"
      >
        <h3 class="mt-2 font-semibold mb-2">{{ $t("game.history") }}</h3>
        <div
          v-for="(item, i) in history"
          :key="i"
          class="text-sm mb-1 flex justify-center items-center gap-2"
        >
          <span>{{ item.question }}</span>
          <span>{{ item.correct ? "✔️" : "❌" }}</span>
          <span>{{ (item.time / 1000).toFixed(2) }} s</span>
        </div>
      </div>

      <div class="flex justify-center mt-4 gap-x-4">
        <button
          class="bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
          @click="handleRestart"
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
