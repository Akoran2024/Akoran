<script setup>
import { onMounted, onBeforeUnmount, watch } from "vue";
import Keyboard from "simple-keyboard";
import "simple-keyboard/build/css/index.css";

const props = defineProps({
  input: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["keypress"]);

let keyboard = null;

function handleKeyDown(event) {
  const key = event.key;
  if (/[0-9]/.test(key)) {
    emit("keypress", key);
  } else if (key === "Backspace") {
    emit("keypress", "{bksp}");
  } else if (key === "Enter") {
    emit("keypress", "{enter}");
  }
}

onMounted(() => {
  keyboard = new Keyboard.default({
    onKeyPress: (button) => emit("keypress", button),
    layout: {
      default: ["1 2 3", "4 5 6", "7 8 9", "{bksp} 0 {enter}"],
    },
    display: {
      "{bksp}": "⌫",
      "{enter}": "OK",
    },
  });

  // sync initial value
  keyboard.setInput(props.input);

  window.addEventListener("keydown", handleKeyDown);
});

// keep keyboard internal state synced with parent input
watch(
  () => props.input,
  (newVal) => {
    if (keyboard) keyboard.setInput(newVal);
  },
);

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown);
  if (keyboard) keyboard.destroy();
});
</script>

<template>
  <div class="simple-keyboard"></div>
</template>
