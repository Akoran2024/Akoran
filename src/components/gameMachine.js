import { createMachine, assign } from "xstate";

const levels = {
  1: { tables: [1, 2, 10], range: [1, 10] },
  2: { tables: [3, 4, 5], range: [1, 10] },
  3: { tables: [6, 7, 8, 9], range: [1, 10] },
  4: { tables: [6, 7, 8, 11], range: [1, 10] },
  5: { tables: [12, 13], range: [1, 10] },
};

function fillDeck(level) {
  const lvl = levels[level];
  const newDeck = [];
  lvl.tables.forEach((table) => {
    for (let m = lvl.range[0]; m <= lvl.range[1]; m++) {
      newDeck.push({ text: `${table} x ${m}`, answer: table * m });
    }
  });
  return newDeck;
}

function generateQuestion(deck) {
  let currentDeck = [...deck];
  if (currentDeck.length === 0) return null; // Should be handled by resetting deck

  const randomIndex = Math.floor(Math.random() * currentDeck.length);
  const nextQuestion = currentDeck.splice(randomIndex, 1)[0];
  return { nextQuestion, remainingDeck: currentDeck };
}

export const gameMachine = createMachine({
  id: "game",
  context: {
    level: 1,
    correct: 0,
    incorrect: 0,
    attempts: 0,
    userAnswer: "",
    question: "",
    correctAnswer: null,
    questionDeck: [],
    history: [],
    timeLeft: 60,
  },
  initial: "idle",
  states: {
    idle: {
      on: {
        START: {
          target: "playing",
          actions: assign(({ event }) => {
            const level = event.level || 1;
            const deck = fillDeck(level);
            const { nextQuestion, remainingDeck } = generateQuestion(deck);
            return {
              level,
              correct: 0,
              incorrect: 0,
              attempts: 0,
              userAnswer: "",
              question: nextQuestion.text,
              correctAnswer: nextQuestion.answer,
              questionDeck: remainingDeck,
              history: [],
              timeLeft: 60,
            };
          }),
        },
      },
    },
    playing: {
      on: {
        TYPE: {
          actions: assign(({ context, event }) => {
            if (context.userAnswer.length < 5) {
              return { userAnswer: context.userAnswer + event.char };
            }
            return {};
          }),
        },
        BACKSPACE: {
          actions: assign(({ context }) => ({
            userAnswer: context.userAnswer.slice(0, -1),
          })),
        },
        SUBMIT: {
          actions: assign(({ context }) => {
            if (context.userAnswer === "") return {};

            const isCorrect = Number(context.userAnswer) === context.correctAnswer;
            const newHistory = [
              ...context.history,
              {
                question: context.question,
                correct: isCorrect,
                // time is harder to track perfectly in machine without more events, 
                // keeping it simple for now or adding timestamp
              },
            ];

            let deck = context.questionDeck;
            if (deck.length === 0) deck = fillDeck(context.level);
            const { nextQuestion, remainingDeck } = generateQuestion(deck);

            return {
              attempts: context.attempts + 1,
              correct: isCorrect ? context.correct + 1 : context.correct,
              incorrect: isCorrect ? context.incorrect : context.incorrect + 1,
              history: newHistory,
              userAnswer: "",
              question: nextQuestion.text,
              correctAnswer: nextQuestion.answer,
              questionDeck: remainingDeck,
            };
          }),
        },
        TICK: {
          actions: assign(({ context }) => ({
            timeLeft: context.timeLeft - 1,
          })),
          target: "checkTime",
        },
        TIME_UP: "gameOver",
        RESTART: {
          target: "playing",
          actions: assign(({ context }) => {
            const deck = fillDeck(context.level);
            const { nextQuestion, remainingDeck } = generateQuestion(deck);
            return {
              correct: 0,
              incorrect: 0,
              attempts: 0,
              userAnswer: "",
              question: nextQuestion.text,
              correctAnswer: nextQuestion.answer,
              questionDeck: remainingDeck,
              history: [],
              timeLeft: 60,
            };
          }),
        },
      },
    },
    checkTime: {
      always: [
        { target: "gameOver", guard: ({ context }) => context.timeLeft <= 0 },
        { target: "playing" },
      ],
    },
    gameOver: {
      on: {
        RESTART: {
          target: "playing",
          actions: assign(({ context }) => {
            const deck = fillDeck(context.level);
            const { nextQuestion, remainingDeck } = generateQuestion(deck);
            return {
              correct: 0,
              incorrect: 0,
              attempts: 0,
              userAnswer: "",
              question: nextQuestion.text,
              correctAnswer: nextQuestion.answer,
              questionDeck: remainingDeck,
              history: [],
              timeLeft: 60,
            };
          }),
        },
      },
    },
  },
});
