const expressionElement = document.querySelector("#expression");
const resultElement = document.querySelector("#result");
const keypad = document.querySelector(".keypad");
const themeToggle = document.querySelector(".theme-toggle");

const operators = new Set(["+", "-", "*", "/", "%"]);
let expression = "";
let justCalculated = false;

function tokenize(value) {
  const tokens = [];
  let number = "";

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    const previous = value[index - 1];

    if (/\d|\./.test(char) || (char === "-" && (index === 0 || operators.has(previous)))) {
      number += char;
      continue;
    }

    if (operators.has(char)) {
      if (number !== "") {
        tokens.push(number);
        number = "";
      }
      tokens.push(char);
    }
  }

  if (number !== "") {
    tokens.push(number);
  }

  return tokens;
}

function calculate(value) {
  const tokens = tokenize(value);

  if (tokens.length === 0 || operators.has(tokens[tokens.length - 1])) {
    throw new Error("Incomplete expression");
  }

  const normalized = tokens.map((token) => (operators.has(token) ? token : Number(token)));

  if (normalized.some((token) => typeof token === "number" && !Number.isFinite(token))) {
    throw new Error("Invalid number");
  }

  for (let index = 1; index < normalized.length - 1; index += 2) {
    const operator = normalized[index];

    if (operator === "*" || operator === "/" || operator === "%") {
      const left = normalized[index - 1];
      const right = normalized[index + 1];
      let total;

      if ((operator === "/" || operator === "%") && right === 0) {
        throw new Error("Cannot divide by zero");
      }

      if (operator === "*") total = left * right;
      if (operator === "/") total = left / right;
      if (operator === "%") total = left % right;

      normalized.splice(index - 1, 3, total);
      index -= 2;
    }
  }

  let total = normalized[0];
  for (let index = 1; index < normalized.length; index += 2) {
    const operator = normalized[index];
    const right = normalized[index + 1];
    total = operator === "+" ? total + right : total - right;
  }

  return Number.parseFloat(total.toFixed(10)).toString();
}

function formatExpression(value) {
  return value
    .replaceAll("*", "×")
    .replaceAll("/", "÷")
    .replaceAll("-", "−");
}

function updateDisplay(preview = true) {
  expressionElement.textContent = expression ? formatExpression(expression) : "0";

  if (!expression) {
    resultElement.textContent = "0";
    return;
  }

  if (!preview || operators.has(expression.at(-1))) {
    return;
  }

  try {
    resultElement.textContent = calculate(expression);
  } catch {
    resultElement.textContent = "Error";
  }
}

function currentNumber() {
  return expression.split(/[+\-*/%]/).at(-1) ?? "";
}

function appendValue(value) {
  const last = expression.at(-1);

  if (justCalculated && !operators.has(value)) {
    expression = "";
  }

  justCalculated = false;

  if (value === ".") {
    if (currentNumber().includes(".")) return;
    expression += currentNumber() === "" ? "0." : ".";
    updateDisplay();
    return;
  }

  if (operators.has(value)) {
    if (!expression && value !== "-") return;
    if (operators.has(last)) {
      expression = expression.slice(0, -1) + value;
    } else {
      expression += value;
    }
    updateDisplay(false);
    return;
  }

  expression += value;
  updateDisplay();
}

function clearAll() {
  expression = "";
  justCalculated = false;
  updateDisplay();
}

function deleteLast() {
  expression = expression.slice(0, -1);
  justCalculated = false;
  updateDisplay();
}

function showResult() {
  if (!expression) return;

  try {
    expression = calculate(expression);
    resultElement.textContent = expression;
    expressionElement.textContent = expression;
    justCalculated = true;
  } catch (error) {
    resultElement.textContent = "Error";
    expressionElement.textContent = error.message;
    justCalculated = true;
  }
}

function flashKey(selector) {
  const key = document.querySelector(selector);
  if (!key) return;

  key.classList.add("is-pressed");
  window.setTimeout(() => key.classList.remove("is-pressed"), 120);
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.action === "clear") clearAll();
  if (button.dataset.action === "delete") deleteLast();
  if (button.dataset.action === "equals") showResult();
  if (button.dataset.value) appendValue(button.dataset.value);
});

document.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/^\d$/.test(key) || key === ".") {
    appendValue(key);
    flashKey(`[data-value="${key}"]`);
    return;
  }

  if (["+", "-", "*", "/", "%"].includes(key)) {
    appendValue(key);
    flashKey(`[data-value="${CSS.escape(key)}"]`);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    showResult();
    flashKey('[data-action="equals"]');
    return;
  }

  if (key === "Backspace") {
    deleteLast();
    flashKey('[data-action="delete"]');
    return;
  }

  if (key === "Escape" || key.toLowerCase() === "c") {
    clearAll();
    flashKey('[data-action="clear"]');
  }
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  themeToggle.querySelector("span").textContent = document.body.classList.contains("dark") ? "☀" : "☾";
});

updateDisplay();
