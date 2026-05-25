// Global State
let currentInput = "0";
let expression = "";
let isScientific = false;
window.angleMode = "deg"; // default angle mode: deg
let soundEnabled = true;
let justEvaluated = false;

// DOM Elements
const currentDisplay = document.getElementById("calc-current");
const expressionDisplay = document.getElementById("calc-expression");
const tabStandard = document.getElementById("tab-standard");
const tabScientific = document.getElementById("tab-scientific");
const scientificPad = document.getElementById("scientific-pad");
const historyDrawer = document.getElementById("history-drawer");
const historyList = document.getElementById("history-list");
const toggleSoundBtn = document.getElementById("toggle-sound");
const toggleHistoryBtn = document.getElementById("toggle-history");
const toggleThemeBtn = document.getElementById("toggle-theme");
const themeIconSun = document.getElementById("theme-icon-sun");
const themeIconMoon = document.getElementById("theme-icon-moon");

// Audio Context Synthesizer for premium click sound
function playClickSound() {
  if (!soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // High frequency click sound transitioning quickly to lower
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.07);
  } catch (e) {
    console.warn("AudioContext playback blocked or failed:", e);
  }
}

// ----------------------------------------------------------------
// Recursive Descent Math Parser
// ----------------------------------------------------------------

class MathParser {
  constructor(input) {
    this.tokens = this.tokenize(input);
    this.index = 0;
  }

  tokenize(str) {
    const tokens = [];
    let i = 0;
    
    // Normalize multiplication and division symbols
    str = str.replace(/×/g, '*').replace(/÷/g, '/');
    
    while (i < str.length) {
      const char = str[i];
      if (/\s/.test(char)) {
        i++;
        continue;
      }
      
      // Numbers (integers and floats)
      if (/[0-9.]/.test(char)) {
        let numStr = "";
        while (i < str.length && /[0-9.]/.test(str[i])) {
          numStr += str[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: parseFloat(numStr) });
        continue;
      }
      
      // Words: functions (sin, cos, tan, sqrt, log, ln) and constants (pi, e)
      if (/[a-zA-Zπ]/.test(char)) {
        let word = "";
        while (i < str.length && /[a-zA-Zπ]/.test(str[i])) {
          word += str[i];
          i++;
        }
        tokens.push({ type: 'WORD', value: word });
        continue;
      }
      
      // Operators and grouping
      if ('+-*/%^()'.includes(char)) {
        tokens.push({ type: 'OPERATOR', value: char });
        i++;
        continue;
      }
      
      i++; // Fallback for safety
    }
    return tokens;
  }

  peek() {
    return this.tokens[this.index];
  }

  next() {
    return this.tokens[this.index++];
  }

  parse() {
    const val = this.expr();
    if (this.index < this.tokens.length) {
      throw new Error("Parsing error");
    }
    return val;
  }

  // expr -> term (( "+" | "-" ) term)*
  expr() {
    let val = this.term();
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'OPERATOR' && (tok.value === '+' || tok.value === '-')) {
        this.next();
        const rhs = this.term();
        if (tok.value === '+') val += rhs;
        else val -= rhs;
      } else {
        break;
      }
    }
    return val;
  }

  // term -> factor (( "*" | "/" | "%" ) factor)*
  term() {
    let val = this.factor();
    while (true) {
      const tok = this.peek();
      if (tok && tok.type === 'OPERATOR' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        this.next();
        const rhs = this.factor();
        if (tok.value === '*') {
          val *= rhs;
        } else if (tok.value === '/') {
          if (rhs === 0) throw new Error("Div by 0");
          val /= rhs;
        } else {
          val %= rhs;
        }
      } else {
        break;
      }
    }
    return val;
  }

  // factor -> power
  factor() {
    return this.power();
  }

  // power -> base ("^" power)?
  power() {
    let val = this.base();
    const tok = this.peek();
    if (tok && tok.type === 'OPERATOR' && tok.value === '^') {
      this.next();
      const rhs = this.power();
      val = Math.pow(val, rhs);
    }
    return val;
  }

  // base -> number | constant | function | "(" expr ")" | "-" base | "+" base
  base() {
    const tok = this.next();
    if (!tok) {
      throw new Error("Missing operand");
    }

    if (tok.type === 'NUMBER') {
      return tok.value;
    }

    if (tok.type === 'OPERATOR') {
      if (tok.value === '-') {
        return -this.base();
      }
      if (tok.value === '+') {
        return this.base();
      }
      if (tok.value === '(') {
        const val = this.expr();
        const closing = this.next();
        if (!closing || closing.value !== ')') {
          throw new Error("Expected ')'");
        }
        return val;
      }
    }

    if (tok.type === 'WORD') {
      const name = tok.value.toLowerCase();
      
      // Constants
      if (name === 'pi' || name === 'π') {
        return Math.PI;
      }
      if (name === 'e') {
        return Math.E;
      }

      // Functions
      const nextTok = this.peek();
      if (nextTok && nextTok.value === '(') {
        this.next(); // Consume '('
        const arg = this.expr();
        const closing = this.next();
        if (!closing || closing.value !== ')') {
          throw new Error("Expected ')'");
        }
        return this.evalFunc(name, arg);
      } else {
        throw new Error("Bad word syntax");
      }
    }

    throw new Error("Parse error");
  }

  evalFunc(name, arg) {
    const isDeg = window.angleMode === 'deg';
    const toRad = (val) => isDeg ? (val * Math.PI / 180) : val;

    switch (name) {
      case 'sin': return Math.sin(toRad(arg));
      case 'cos': return Math.cos(toRad(arg));
      case 'tan': return Math.tan(toRad(arg));
      case 'sqrt':
        if (arg < 0) throw new Error("Negative sqrt");
        return Math.sqrt(arg);
      case 'log':
        if (arg <= 0) throw new Error("Domain error");
        return Math.log10(arg);
      case 'ln':
        if (arg <= 0) throw new Error("Domain error");
        return Math.log(arg);
      default:
        throw new Error("Bad function");
    }
  }
}

// Format raw string for implicit multiplications
function insertImplicitMultiplication(str) {
  // Digit/constant followed by '(' e.g. 5( -> 5*(
  let res = str.replace(/(\d|π|e)(\()/g, '$1*($2');
  // Closing paren followed by '(' e.g. )( -> )*(
  res = res.replace(/(\))(\()/g, '$1*($2');
  // Closing paren followed by digit e.g. )5 -> )*5
  res = res.replace(/(\))(\d)/g, '$1*($2');
  // Digit/constant/paren followed by a word/constant e.g. 5sin -> 5*sin, πsin -> π*sin, )sin -> )*sin
  res = res.replace(/(\d|\)|π|e)([a-zA-Zπ])/g, '$1*$2');
  // Digit/constant/paren followed by e or π e.g. 5e -> 5*e, )e -> )*e
  res = res.replace(/(\d|\))([πe])/g, '$1*$2');
  return res;
}

// ----------------------------------------------------------------
// Calculation Logic
// ----------------------------------------------------------------

function updateDisplay() {
  currentDisplay.innerText = currentInput;
  expressionDisplay.innerText = expression;
  // Scroll to end of the display
  currentDisplay.scrollLeft = currentDisplay.scrollWidth;
  expressionDisplay.scrollLeft = expressionDisplay.scrollWidth;
}

function inputNumber(num) {
  playClickSound();
  if (justEvaluated) {
    currentInput = num;
    expression = "";
    justEvaluated = false;
  } else {
    if (currentInput === "0" || currentInput === "Error") {
      currentInput = num;
    } else {
      currentInput += num;
    }
  }
  updateDisplay();
}

function inputDecimal() {
  playClickSound();
  if (justEvaluated) {
    currentInput = "0.";
    expression = "";
    justEvaluated = false;
    updateDisplay();
    return;
  }

  // Check if currentInput already contains a decimal point
  // We split by standard mathematical operators to check the current token
  const tokens = currentInput.split(/[+\-×÷%^()]/);
  const currentToken = tokens[tokens.length - 1];
  
  if (!currentToken.includes(".")) {
    currentInput += ".";
  }
  updateDisplay();
}

function inputOperator(op) {
  playClickSound();
  if (currentInput === "Error") return;

  if (justEvaluated) {
    expression = currentInput + " " + op + " ";
    currentInput = "0";
    justEvaluated = false;
  } else {
    if (currentInput !== "0" && currentInput !== "") {
      expression += currentInput + " " + op + " ";
      currentInput = "0";
    } else if (expression !== "") {
      // If operator already exists, replace it
      const trimmed = expression.trim();
      const lastChar = trimmed[trimmed.length - 1];
      if ("+-×÷%^".includes(lastChar)) {
        expression = trimmed.substring(0, trimmed.length - 1) + op + " ";
      } else {
        expression += " " + op + " ";
      }
    }
  }
  updateDisplay();
}

function inputFunction(funcName) {
  playClickSound();
  if (justEvaluated) {
    expression = funcName + "(";
    currentInput = "0";
    justEvaluated = false;
  } else {
    if (currentInput === "0") {
      expression += funcName + "(";
    } else {
      expression += currentInput + " × " + funcName + "(";
      currentInput = "0";
    }
  }
  updateDisplay();
}

function inputConstant(constSym) {
  playClickSound();
  if (justEvaluated) {
    currentInput = constSym;
    expression = "";
    justEvaluated = false;
  } else {
    if (currentInput === "0") {
      currentInput = constSym;
    } else {
      currentInput += constSym;
    }
  }
  updateDisplay();
}

function inputParenthesis(paren) {
  playClickSound();
  if (justEvaluated) {
    expression = paren;
    currentInput = "0";
    justEvaluated = false;
  } else {
    if (currentInput !== "0" && currentInput !== "") {
      expression += currentInput + paren;
      currentInput = "0";
    } else {
      expression += paren;
    }
  }
  updateDisplay();
}

function negateValue() {
  playClickSound();
  if (currentInput === "Error" || currentInput === "0") return;
  
  if (currentInput.startsWith("-")) {
    currentInput = currentInput.slice(1);
  } else {
    currentInput = "-" + currentInput;
  }
  updateDisplay();
}

function clearAll() {
  playClickSound();
  currentInput = "0";
  expression = "";
  justEvaluated = false;
  updateDisplay();
}

function backspace() {
  playClickSound();
  if (currentInput !== "0" && currentInput !== "") {
    currentInput = currentInput.slice(0, -1);
    if (currentInput === "" || currentInput === "-") {
      currentInput = "0";
    }
  } else if (expression !== "") {
    // Trim and delete last item in expression
    let trimmed = expression.trim();
    if (trimmed.endsWith("(")) {
      // Could be a function name e.g. sin(
      const words = ["sin(", "cos(", "tan(", "sqrt(", "log(", "ln("];
      let matched = false;
      for (const w of words) {
        if (trimmed.endsWith(w)) {
          expression = trimmed.substring(0, trimmed.length - w.length);
          matched = true;
          break;
        }
      }
      if (!matched) {
        expression = trimmed.slice(0, -1);
      }
    } else {
      expression = trimmed.slice(0, -1);
    }
  }
  updateDisplay();
}

function calculateResult() {
  playClickSound();
  if (currentInput === "Error") return;

  // Build full raw string
  let fullExpression = expression;
  if (currentInput !== "0" && currentInput !== "") {
    fullExpression += currentInput;
  }

  // Clean empty trailings
  fullExpression = fullExpression.trim();
  const lastChar = fullExpression[fullExpression.length - 1];
  if ("+-×÷%^".includes(lastChar)) {
    fullExpression = fullExpression.slice(0, -1).trim();
  }

  if (!fullExpression) return;

  try {
    // Insert implicit multiplications
    const processedExpr = insertImplicitMultiplication(fullExpression);
    
    // Auto-balance parentheses if they're unmatched
    let balancedExpr = processedExpr;
    const openCount = (balancedExpr.match(/\(/g) || []).length;
    const closeCount = (balancedExpr.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      balancedExpr += ")".repeat(openCount - closeCount);
    }

    const parser = new MathParser(balancedExpr);
    const rawResult = parser.parse();
    
    // Format the output
    let finalResult;
    if (isNaN(rawResult) || !isFinite(rawResult)) {
      finalResult = "Error";
    } else {
      // Solve floating point precision issues (e.g. 0.1 + 0.2 = 0.30000000000000004)
      finalResult = Number(rawResult.toFixed(12)).toString();
    }

    // Save to history
    saveToHistory(fullExpression, finalResult);

    expression = fullExpression + " =";
    currentInput = finalResult;
    justEvaluated = true;

  } catch (err) {
    console.error(err);
    currentInput = "Error";
    justEvaluated = true;
  }
  updateDisplay();
}

// ----------------------------------------------------------------
// History Operations
// ----------------------------------------------------------------

function saveToHistory(expr, result) {
  if (result === "Error") return;
  
  const history = JSON.parse(localStorage.getItem("calc_history") || "[]");
  // Check if calculation already exists as the last entry to avoid duplicates
  if (history.length > 0 && history[0].expression === expr && history[0].result === result) {
    return;
  }
  
  history.unshift({ expression: expr, result });
  if (history.length > 50) history.pop(); // keep top 50
  
  localStorage.setItem("calc_history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("calc_history") || "[]");
  if (history.length === 0) {
    historyList.innerHTML = '<div class="no-history">No history yet</div>';
    return;
  }

  historyList.innerHTML = history.map((item, idx) => `
    <div class="history-item" onclick="loadHistoryItem(${idx})">
      <div class="history-item-exp">${item.expression}</div>
      <div class="history-item-res">${item.result}</div>
    </div>
  `).join("");
}

window.loadHistoryItem = function(index) {
  playClickSound();
  const history = JSON.parse(localStorage.getItem("calc_history") || "[]");
  if (history[index]) {
    currentInput = history[index].result;
    expression = "";
    justEvaluated = false;
    updateDisplay();
    
    // Close history drawer on mobile screens
    if (window.innerWidth < 900) {
      historyDrawer.classList.add("closed");
    }
  }
};

window.clearHistory = function() {
  playClickSound();
  localStorage.setItem("calc_history", "[]");
  renderHistory();
};

// ----------------------------------------------------------------
// Control Operations
// ----------------------------------------------------------------

window.switchMode = function(mode) {
  playClickSound();
  if (mode === 'scientific') {
    isScientific = true;
    tabScientific.classList.add("active");
    tabStandard.classList.remove("active");
    scientificPad.classList.remove("hidden-pad");
  } else {
    isScientific = false;
    tabStandard.classList.add("active");
    tabScientific.classList.remove("active");
    scientificPad.classList.add("hidden-pad");
  }
};

window.toggleDegRad = function() {
  playClickSound();
  const btn = document.getElementById("btn-deg-rad");
  if (window.angleMode === 'deg') {
    window.angleMode = 'rad';
    btn.innerText = 'rad';
    btn.classList.add("sound-active");
  } else {
    window.angleMode = 'deg';
    btn.innerText = 'deg';
    btn.classList.remove("sound-active");
  }
};

// Initialize settings
function initControls() {
  // Sound Setup
  const savedSound = localStorage.getItem("calc_sound_enabled");
  if (savedSound !== null) {
    soundEnabled = savedSound === "true";
  }
  updateSoundButtonState();

  toggleSoundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("calc_sound_enabled", soundEnabled);
    updateSoundButtonState();
    playClickSound();
  });

  // History Drawer Setup
  toggleHistoryBtn.addEventListener("click", () => {
    playClickSound();
    historyDrawer.classList.toggle("closed");
  });

  // Theme Setup
  const savedTheme = localStorage.getItem("calc_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIconState(savedTheme);

  toggleThemeBtn.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("calc_theme", nextTheme);
    updateThemeIconState(nextTheme);
    playClickSound();
  });

  // Render History Initially
  renderHistory();
}

function updateSoundButtonState() {
  if (soundEnabled) {
    toggleSoundBtn.classList.add("sound-active");
  } else {
    toggleSoundBtn.classList.remove("sound-active");
  }
}

function updateThemeIconState(theme) {
  if (theme === "dark") {
    themeIconSun.classList.remove("hidden");
    themeIconMoon.classList.add("hidden");
  } else {
    themeIconSun.classList.add("hidden");
    themeIconMoon.classList.remove("hidden");
  }
}

// ----------------------------------------------------------------
// Keyboard Shortcuts
// ----------------------------------------------------------------

document.addEventListener("keydown", (e) => {
  const key = e.key;

  // Handle numbers
  if (/[0-9]/.test(key)) {
    inputNumber(key);
    return;
  }

  // Handle decimals
  if (key === ".") {
    inputDecimal();
    return;
  }

  // Handle operators
  if (key === "+") {
    inputOperator("+");
    return;
  }
  if (key === "-") {
    inputOperator("-");
    return;
  }
  if (key === "*") {
    inputOperator("×");
    return;
  }
  if (key === "/") {
    e.preventDefault();
    inputOperator("÷");
    return;
  }
  if (key === "%") {
    inputOperator("%");
    return;
  }
  if (key === "^") {
    inputOperator("^");
    return;
  }

  // Handle parentheses
  if (key === "(") {
    inputParenthesis("(");
    return;
  }
  if (key === ")") {
    inputParenthesis(")");
    return;
  }

  // Handle special operations
  if (key === "Enter" || key === "=") {
    e.preventDefault();
    calculateResult();
    return;
  }
  if (key === "Backspace") {
    backspace();
    return;
  }
  if (key === "Escape") {
    clearAll();
    return;
  }
});

// Run Init
initControls();
updateDisplay();
