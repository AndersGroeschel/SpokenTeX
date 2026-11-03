"use client";

import { useEffect } from "react";
import { initBoard } from "@/lib/spokentex/board";

const PENS = [
  { color: "#16202c", label: "Black marker" },
  { color: "#1356b8", label: "Blue marker" },
  { color: "#c62828", label: "Red marker" },
  { color: "#1b7a3d", label: "Green marker" },
];

export default function Home() {
  useEffect(() => initBoard(), []);

  return (
    <div className="wrap">
      <div className="frame">
        <div className="board">
          <div className="title">SpokenTeX board</div>
          <div className="sheet" id="sheet"></div>
          <div className="current">
            <div className="label">
              <span>Writing now</span>
              <span className="rec" id="recTag">● listening</span>
              <span id="hintCmd">
                say &quot;end equation&quot; to finish it. Click a word gap to move the cursor.
              </span>
            </div>
            <div className="cur-math" id="curMath"></div>
            <div
              className="wordline"
              id="wordline"
              aria-label="Current equation as words. Click between words to move the cursor."
            ></div>
          </div>
        </div>
      </div>
      <div className="tray">
        <div className="row">
          <button id="mic" type="button">
            <span className="dot"></span>
            <span id="micLabel">Start listening</span>
          </button>
          <button id="back" type="button" title='Delete the last word (or say "backspace")'>
            ⌫ Backspace
          </button>
          <button id="curL" type="button" title='Move cursor one word left (or say "move left")'>
            ◀ Cursor
          </button>
          <button id="curR" type="button" title='Move cursor one word right (or say "move right")'>
            Cursor ▶
          </button>
          <button id="endEq" type="button" title='Finish this equation (or say "end equation")'>
            End equation
          </button>
          <button id="scratch" type="button" title="Erase the equation being written">
            Scratch
          </button>
          <span className="sp"></span>
          <span className="pens" role="group" aria-label="Marker color">
            {PENS.map((p, i) => (
              <button
                key={p.color}
                type="button"
                className="pen"
                data-c={p.color}
                style={{ background: p.color }}
                aria-label={p.label}
                aria-pressed={i === 0}
              ></button>
            ))}
          </span>
        </div>
        <div className="row">
          <span id="status" role="status">Ready.</span>
          <label className="opt">
            Language
            <select id="lang">
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="en-IN">English (India)</option>
              <option value="en-AU">English (Australia)</option>
            </select>
          </label>
          <label className="opt">
            <input type="checkbox" id="keepcaps" /> Trust recognizer capitals
          </label>
          <button id="copyAll" type="button">Copy LaTeX</button>
          <button id="dlTex" type="button">.tex</button>
          <button id="dlMd" type="button">.md</button>
          <button id="clear" type="button">Erase board</button>
          <span id="toast" role="status"></span>
        </div>
      </div>
      <details className="guide">
        <summary>Marker guide: what to say</summary>
        <div className="g">
          <section>
            <h3>Control words</h3>
            <ul>
              <li><b>end equation</b> <i>moves it onto the board</i></li>
              <li><b>backspace</b> <i>removes the last word; say it again for more</i></li>
              <li><b>scratch that</b> <i>erases the equation being written</i></li>
              <li><b>erase board</b> <i>clears everything</i></li>
              <li>
                <b>move left</b>, <b>move right 3</b>, <b>cursor to start</b>, <b>cursor to end</b>{" "}
                <i>move the cursor; new words go in at the cursor</i>
              </li>
              <li><b>forward delete</b> <i>removes the word after the cursor</i></li>
            </ul>
          </section>
          <section>
            <h3>Algebra</h3>
            <ul>
              <li><b>x squared plus 2 x</b></li>
              <li><b>a over b</b> <i>&quot;2 x over 3&quot; is 2x/3</i></li>
              <li><b>square root of x</b> <i>or &quot;square root of x plus 1 end root&quot;</i></li>
              <li><b>e to the minus t over tau</b></li>
              <li><b>begin … end</b>, <b>open paren … close paren</b></li>
              <li><b>x sub i j</b>, <b>n choose k</b>, <b>plus or minus</b></li>
            </ul>
          </section>
          <section>
            <h3>Calculus</h3>
            <ul>
              <li><b>integral from 0 to 1 of x squared dx</b></li>
              <li><b>double integral over D of f dA</b></li>
              <li><b>sum from n equals 1 to infinity of 1 over n squared</b></li>
              <li><b>limit as x approaches 0 of sine x over x</b></li>
              <li><b>d squared y over d x squared</b>, <b>partial f over partial x</b></li>
              <li><b>y double prime</b>, <b>x dot</b></li>
            </ul>
          </section>
          <section>
            <h3>Linear algebra</h3>
            <ul>
              <li>
                <b>matrix a next b row c next d end matrix</b>{" "}
                <i>&quot;end matrix&quot; leaves the matrix; keep talking to multiply or set it equal to something</i>
              </li>
              <li><b>3 by 3 matrix 1 0 0 0 1 0 0 0 1</b></li>
              <li><b>determinant of A</b>, <b>A transpose</b>, <b>A inverse</b></li>
              <li><b>bold x</b>, <b>x hat</b>, <b>capital A</b>, <b>del cross F</b></li>
            </ul>
          </section>
          <section>
            <h3>Engineering</h3>
            <ul>
              <li><b>laplace transform of f of t</b></li>
              <li><b>e to the j omega t</b></li>
              <li><b>v sub out equals 5 volts</b></li>
              <li><b>magnitude of z</b>, <b>real part of z</b></li>
              <li><b>cases … if … row … otherwise end cases</b></li>
              <li><b>text because end text</b></li>
            </ul>
          </section>
          <section>
            <h3>Physics, thermo, aero, astro</h3>
            <ul>
              <li>
                <b>rocket equation</b>, <b>vis viva equation</b>, <b>ideal gas law</b>, <b>lift equation</b>,{" "}
                <b>navier stokes</b> <i>say the name; the whole equation appears</i>
              </li>
              <li>
                <b>gravitational parameter</b>, <b>specific impulse</b>, <b>mach number</b>,{" "}
                <b>reynolds number</b>, <b>specific heat ratio</b>, <b>semi major axis</b>
              </li>
              <li>
                <b>temperature equals 300 kelvin</b>, <b>101 kilopascals</b>, <b>7.8 kilometers per second</b>
              </li>
              <li><b>m dot</b>, <b>delta v</b>, <b>c sub p</b>, <b>angle of attack</b></li>
              <li><b>begin gamma minus 1 end over 2</b> <i>group the top of a fraction</i></li>
              <li>
                Say <b>capital</b> for uppercase symbols: <b>capital t sub 0</b> gives T<sub>0</sub>.
              </li>
            </ul>
          </section>
        </div>
      </details>
    </div>
  );
}
