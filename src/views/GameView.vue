<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import VirtualKeyboard from "../components/VirtualKeyboard.vue";

// read the route and navigate
const route = useRoute();
const router = useRouter();

// get the level from URL query
const level = Number(route.query.level);

// current question and correct answer
const question = ref(null);
const correctAnswer = ref(null);

// deck of questions to avoid repetition and ensure equal probability
const questionDeck = ref([]);

// game timer (seconds)
const timeLeft = ref(60);
let timer = null;

// start time of current question
let questionStartTime = 0;

// game statistics
const attempts = ref(0);
const correct = ref(0);
const incorrect = ref(0);

// history of questions with correctness and time spent
const history = ref([]);

// game over state
const gameOver = ref(false);

// user input answer
const userAnswer = ref("");

// level configurations (cleaned from probability and special rules)
const levels = {
  1: { tables: [1, 2, 10], range: [1, 10] },
  2: { tables: [3, 4, 5], range: [1, 10] },
  3: { tables: [6, 7, 8, 9], range: [1, 10] },
  4: { tables: [6, 7, 8, 11], range: [6, 9] },
  5: { tables: [12, 13], range: [1, 10] },
};

// handle physical keyboard events
function handleKeyDown(event) {
  if (gameOver.value) return;

  const key = event.key;

  if (/[0-9]/.test(key)) {
    onKeyPress(key);
  } else if (key === "Backspace") {
    onKeyPress("{bksp}");
  } else if (key === "Enter") {
    onKeyPress("{enter}");
  }
}

// validate level and start game
onMounted(() => {
  if (!levels[level]) {
    router.push({ name: "home" });
    return;
  }

  generateQuestion();
  startTimer();
  window.addEventListener("keydown", handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown);
  if (timer) clearInterval(timer);
});

// fill the deck with all possible combinations for the level
function fillDeck() {
  const lvl = levels[level];
  const newDeck = [];

  lvl.tables.forEach((table) => {
    for (let m = lvl.range[0]; m <= lvl.range[1]; m++) {
      newDeck.push({
        text: `${table} x ${m}`,
        answer: table * m,
      });
    }
  });

  questionDeck.value = newDeck;
}

function generateQuestion() {
  // if deck is empty, refill it
  if (questionDeck.value.length === 0) {
    fillDeck();
  }

  // pick a random index from the deck
  const randomIndex = Math.floor(Math.random() * questionDeck.value.length);
  
  // remove the question from the deck so it doesn't repeat
  const nextQuestion = questionDeck.value.splice(randomIndex, 1)[0];

  question.value = nextQuestion.text;
  correctAnswer.value = nextQuestion.answer;

  // save start time for timing
  questionStartTime = performance.now();
}

// start the countdown timer
function startTimer() {
  timer = setInterval(() => {
    timeLeft.value--;

    if (timeLeft.value <= 0) {
      clearInterval(timer);
      gameOver.value = true;
    }
  }, 1000);
}

// handle answer submission
function submitAnswer() {
  if (gameOver.value || userAnswer.value === "") return;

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

// handle key press from virtual keyboard component
function onKeyPress(button) {
  if (gameOver.value) return;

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

// restart current level
function restartLevel() {
  if (timer) clearInterval(timer);
  timeLeft.value = 60;
  attempts.value = 0;
  correct.value = 0;
  incorrect.value = 0;
  history.value = [];
  gameOver.value = false;
  questionDeck.value = []; 

  userAnswer.value = "";
  generateQuestion();
  startTimer();
}
</script>

<template>
  <div class="p-6 max-w-md mx-auto text-center">
    <h1 class="text-xl font-semibold mb-4">
      {{ $t("game.time") }}: {{ timeLeft }}
    </h1>

    <h2 class="text-3xl font-bold my-6">
      {{ question }}
    </h2>

    <div class="text-3xl mb-6 bg-gray-100 p-4 rounded h-20 flex items-center justify-center">
      {{ userAnswer || "_" }}
    </div>

    <VirtualKeyboard 
      :input="userAnswer" 
      @keypress="onKeyPress" 
    />

    <div class="mt-6 bg-gray-100 p-4 rounded text-center">
      <p>{{ $t("game.attempts") }}: {{ attempts }}</p>
      <p class="text-green-600">{{ $t("game.correct") }}: {{ correct }}</p>
      <p class="text-red-600">{{ $t("game.incorrect") }}: {{ incorrect }}</p>
    </div>

    <div v-if="gameOver" class="mt-6 bg-gray-100 p-4 rounded text-center">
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
        @click="restartLevel"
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
</template>