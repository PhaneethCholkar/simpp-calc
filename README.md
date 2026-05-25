# AuraCalc - Premium Glassmorphic Calculator

AuraCalc is a beautifully designed, modern glassmorphic web calculator application featuring both **Standard** and **Scientific** modes, persistent calculation history, keyboard shortcuts, sound feedback, and real-time light/dark theme switching.

---

## ✨ Features

- **💎 Modern Glassmorphic Design**: Clean frosted-glass aesthetic (`backdrop-filter: blur(25px)`), subtle borders, soft shadows, and colorful ambient background orbs.
- **🔄 Standard & Scientific Modes**: Switch seamlessly between basic arithmetic and scientific computations (trigonometry, powers, square roots, logs, and constants like $\pi$ and $e$).
- **💾 Persistent History Panel**: Keep track of your last 50 calculations. Tap any history item to instantly load it back into the active calculator display.
- **🎹 Comprehensive Keyboard Support**: Control the calculator entirely with your keyboard (numbers, operators, parentheses, Backspace for delete, Escape for clear, and Enter for evaluation).
- **🔊 Web Audio API Synthesizer**: Features custom acoustic feedback. The physical button-click sounds are synthesized on-the-fly with zero network/file dependencies.
- **🌓 Dual-Theme Toggle**: Smoothly transition between neon Dark mode (default) and crisp Light mode.
- **📱 Fully Responsive**: Custom CSS rules handle seamless transitions from mobile screens to desktop layouts.

---

## 🛠️ Tech Stack

- **Markup**: Semantic HTML5 with custom inline SVG graphics.
- **Styling**: Vanilla CSS3, featuring HSL custom properties (theme variables), CSS Grid & Flexbox, and floating ambient animations.
- **Logic**: Custom Recursive Descent Parser in ES6 JavaScript (safely evaluates equations, parenthesis balancing, and trigonometric angles in degrees or radians without using `eval()`).
- **Server**: Dependency-free Node.js static file server (`server.js`).

---

## 🚀 How to Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine.

### Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/PhaneethCholkar/simpp-calc.git
   cd simpp-calc
   ```

2. **Launch the server**:
   Run the local static server using the built-in startup script:
   ```bash
   npm run dev
   ```
   *Alternatively, you can run:*
   ```bash
   node server.js
   ```

3. **Open the app**:
   Access the calculator in your browser at:
   **[http://localhost:3000](http://localhost:3000)**

---

## ⌨️ Keyboard Shortcuts Reference

| Keyboard Key | Action |
| :--- | :--- |
| `0` - `9` | Input Number |
| `.` | Decimal Point |
| `+`, `-`, `*`, `/` | Addition, Subtraction, Multiplication, Division (`+`, `-`, `×`, `÷`) |
| `%` | Modulo |
| `^` | Exponentiation ($x^y$) |
| `(`, `)` | Parentheses |
| `Enter` or `=` | Calculate Result |
| `Backspace` | Erase Last Character |
| `Escape` | Reset Display (`AC`) |

---

## 📁 File Structure

```text
├── index.html        # Main semantic HTML structure & layout
├── style.css         # Custom HSL design tokens, themes, glassmorphism & responsive layouts
├── script.js        # Calculator logic, recursive expression parser, keyboard & theme handlers
├── server.js         # Dependency-free development static server
├── package.json      # Node scripts configuration
└── README.md         # Project documentation
```
