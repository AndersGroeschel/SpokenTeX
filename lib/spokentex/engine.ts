// SpokenTeX engine: turns spoken math ("x squared over 2") into LaTeX.
// Pure functions, no DOM. Ported verbatim from the original SpokenTeX.html.

/** A spoken keyword's behaviour. Which fields are set decides how the parser treats it. */
export interface KwDef {
  name: string;
  rel?: string;            // relation / separator emitted between expressions
  atom?: boolean;          // can start an atom
  atomTex?: string;        // fixed TeX for a symbol / named equation
  kind?: string;
  add?: string;            // additive operator
  bin?: string;            // multiplicative operator
  sp?: string;             // special parse routine
  long?: boolean;
  post?: 'sup' | 'prime' | 'raw' | 'accent';
  arg?: string;            // argument for postfix keywords
  ambiguous?: boolean;
  open?: string;           // opening delimiter
  closer?: boolean;
  ch?: string;             // closing delimiter character
  endlike?: boolean;
  idx?: string;            // root index
  tex?: string;
  cmd?: string;            // derivative symbol
  order?: number;
  env?: string;            // matrix environment
  style?: string;
  l?: string; r?: string;  // delimiter pair
  func?: boolean; termArg?: boolean; bare?: boolean; brace?: boolean; logbase?: boolean;
  callable?: boolean;
}
type KwProps = Omit<KwDef, 'name'>;

export interface Token {
  k: 'num' | 'var' | 'kw' | 'word' | 'diff' | 'textlit';
  /** Value: the number, variable letter/Greek name, or keyword name ('' for other kinds). */
  v: string;
  src: string;
  tex?: string;
  letter?: boolean;
  greek?: boolean;
  word?: boolean;          // number spoken as a word ("twenty")
  vbar?: boolean;
  dims?: [number, number]; // "R by C matrix"
}

/** A parsed piece of TeX plus what the parser needs to know about it. */
interface Item {
  tex: string;
  kind?: string;
  op?: boolean;
  callable?: boolean;
  hasSup?: boolean;
  hasSub?: boolean;
}
interface Product { items: Item[]; tex: string; }
interface ParseOpts { implicitOnly?: boolean; }
export interface ConvertOpts { keepCase?: boolean; }
export interface ConvertResult { tex: string; ok: boolean; error?: string; }

const KW: Record<string, KwDef> = {}, PH: Record<string, string> = {};
function def(phrases: string[], name: string, props?: KwProps) { KW[name] = Object.assign({ name }, props || {}); for (const p of phrases) PH[p] = name; }
const rel = (ph: string[], n: string, t: string) => def(ph, n, { rel: ' ' + t + ' ' });
const atom = (ph: string[], n: string, t: string) => def(ph, n, { atom: true, atomTex: t, kind: 'sym' });

// relations
rel(['equals', 'is equal to', 'equal to', 'equals to', 'equal'], 'eq', '=');
rel(['not equal to', 'does not equal', 'not equals', 'is not equal to'], 'neq', '\\neq');
rel(['less than', 'is less than'], 'lt', '<');
rel(['greater than', 'is greater than'], 'gt', '>');
rel(['less than or equal to', 'less than or equals', 'at most'], 'le', '\\le');
rel(['greater than or equal to', 'greater than or equals', 'at least'], 'ge', '\\ge');
rel(['much less than'], 'll', '\\ll');
rel(['much greater than'], 'gg', '\\gg');
rel(['approximately', 'approximately equal to', 'approximately equals', 'is approximately'], 'approx', '\\approx');
rel(['proportional to', 'is proportional to'], 'propto', '\\propto');
rel(['is congruent to', 'is equivalent to', 'identical to', 'congruent to'], 'equiv', '\\equiv');
rel(['defined as', 'is defined as', 'is defined to be'], 'defas', ':=');
rel(['implies'], 'implies', '\\Rightarrow');
rel(['if and only if'], 'iff', '\\Leftrightarrow');
rel(['maps to'], 'mapsto', '\\mapsto');
rel(['approaches', 'goes to', 'tends to', 'tends towards', 'arrow', 'right arrow'], 'arrow', '\\to');
rel(['left arrow'], 'larrow', '\\leftarrow');
rel(['in', 'is in', 'belongs to', 'element of', 'is an element of'], 'in', '\\in');
rel(['not in', 'is not in', 'not an element of'], 'notin', '\\notin');
rel(['subset of', 'is a subset of'], 'subset', '\\subset');
rel(['subset or equal to', 'subset equal'], 'subseteq', '\\subseteq');
rel(['superset of'], 'supset', '\\supset');
rel(['union'], 'cup', '\\cup');
rel(['intersection', 'intersect'], 'cap', '\\cap');
rel(['perpendicular to'], 'perp', '\\perp');
rel(['parallel to'], 'par', '\\parallel');
rel(['similar to'], 'sim', '\\sim');
rel(['therefore'], 'therefore', '\\therefore');
rel(['such that'], 'suchthat', '\;\\text{s.t.}\;');
rel(['and'], 'and', '\\text{ and }');
rel(['or'], 'or', '\\text{ or }');
rel(['if'], 'if', '\\text{ if }');
rel(['for'], 'for', '\\text{ for }');
rel(['where'], 'where', '\\text{ where }');
rel(['when'], 'when', '\\text{ when }');
rel(['otherwise'], 'otherwise', '\\text{otherwise}');
def(['comma'], 'comma', { rel: ',\; ' });
def(['semicolon'], 'semi', { rel: ';\; ' });
def(['colon'], 'colon', { rel: ' : ' });

// atoms
atom(['infinity', 'infinite'], 'inf', '\\infty');
atom(['nabla', 'del'], 'nabla', '\\nabla');
atom(['empty set'], 'emptyset', '\\emptyset');
atom(['real numbers', 'the reals', 'reals'], 'reals', '\\mathbb{R}');
atom(['complex numbers'], 'complexes', '\\mathbb{C}');
atom(['integers'], 'integers', '\\mathbb{Z}');
atom(['natural numbers'], 'naturals', '\\mathbb{N}');
atom(['rational numbers'], 'rationals', '\\mathbb{Q}');
atom(['identity matrix'], 'identity', '\\mathbf{I}');
atom(['zero vector'], 'zerovec', '\\mathbf{0}');
atom(['ellipsis', 'dot dot dot', 'dots'], 'ldots', '\\ldots');
atom(['for all'], 'forall', '\\forall');
atom(['there exists'], 'exists', '\\exists');
atom(['one half', 'a half', 'half'], 'half', '\\frac{1}{2}');
atom(['one third'], 'third', '\\frac{1}{3}');
atom(['two thirds'], 'twothirds', '\\frac{2}{3}');
atom(['one quarter', 'one fourth'], 'quarter', '\\frac{1}{4}');
atom(['three quarters', 'three fourths'], 'threeq', '\\frac{3}{4}');

// operators
def(['plus'], 'plus', { add: '+' });
def(['minus', 'subtract'], 'minus', { add: '-' });
def(['plus or minus'], 'pm', { add: '\\pm' });
def(['minus or plus'], 'mp', { add: '\\mp' });
def(['negative'], 'neg', {});
def(['times', 'multiplied by'], 'times', { bin: '\\times' });
def(['cross', 'cross product'], 'cross', { bin: '\\times' });
def(['dot product'], 'dotprod', { bin: '\\cdot' });
def(['divided by'], 'div', { bin: '\\div' });
def(['mod', 'modulo'], 'mod', { bin: '\\bmod' });
def(['over'], 'over', { sp: 'over' });
def(['choose'], 'choose', { sp: 'over' });
def(['sub', 'subscript', 'underscore'], 'sub', { sp: 'sub' });
def(['to the', 'raised to the', 'raised to', 'superscript', 'caret'], 'pow', { sp: 'pow' });
def(['to the power of', 'to the power', 'raised to the power of', 'raised to the power'], 'powof', { sp: 'pow', long: true });

// postfix
def(['squared'], 'sq', { post: 'sup', arg: '2' });
def(['cubed'], 'cu', { post: 'sup', arg: '3' });
def(['inverse'], 'inv', { post: 'sup', arg: '-1' });
def(['transpose'], 'transp', { post: 'sup', arg: '\\mathsf{T}' });
def(['dagger', 'hermitian', 'conjugate transpose'], 'dagger', { post: 'sup', arg: '\\dagger' });
def(['conjugate', 'star'], 'conj', { post: 'sup', arg: '*' });
def(['degrees', 'degree'], 'deg', { post: 'sup', arg: '\\circ' });
def(['from the right', 'from above'], 'fromr', { post: 'sup', arg: '+' });
def(['from the left', 'from below'], 'froml', { post: 'sup', arg: '-' });
def(['prime'], 'prime', { post: 'prime', arg: "'" });
def(['double prime'], 'prime2', { post: 'prime', arg: "''" });
def(['triple prime'], 'prime3', { post: 'prime', arg: "'''" });
def(['factorial', 'bang'], 'fact', { post: 'raw', arg: '!' });
def(['percent'], 'pct', { post: 'raw', arg: '\\%' });
def(['hat'], 'hat', { post: 'accent', arg: '\\hat' });
def(['bar'], 'barr', { post: 'accent', arg: '\\overline' });
def(['tilde'], 'tilde', { post: 'accent', arg: '\\tilde' });
def(['double dot'], 'ddot', { post: 'accent', arg: '\\ddot' });
def(['dot'], 'dot', { post: 'accent', arg: '\\dot', bin: '\\cdot', ambiguous: true });
const unit = (ph: string[], n: string, t: string) => def(ph, n, { post: 'raw', arg: '\\,' + t });
unit(['ohms', 'ohm'], 'ohm', '\\Omega'); unit(['volts', 'volt'], 'volt', '\\mathrm{V}');
unit(['amps', 'amperes', 'amp'], 'amp', '\\mathrm{A}'); unit(['hertz'], 'hz', '\\mathrm{Hz}');
unit(['watts'], 'watt', '\\mathrm{W}'); unit(['farads'], 'farad', '\\mathrm{F}');
unit(['henries'], 'henry', '\\mathrm{H}'); unit(['meters'], 'meter', '\\mathrm{m}');
unit(['seconds', 'second'], 'secs', '\\mathrm{s}'); unit(['newtons'], 'newton', '\\mathrm{N}');
unit(['joules'], 'joule', '\\mathrm{J}'); unit(['kilohms', 'kilo ohms'], 'kohm', '\\mathrm{k}\\Omega');

// delimiters / structure
def(['open paren', 'open parenthesis', 'left paren', 'left parenthesis', 'open parentheses', 'open round bracket'], 'lp', { atom: true, open: '(' });
def(['close paren', 'close parenthesis', 'right paren', 'right parenthesis', 'close parentheses'], 'rp', { closer: true, ch: ')' });
def(['open bracket', 'left bracket', 'open square bracket'], 'lb', { atom: true, open: '[' });
def(['close bracket', 'right bracket', 'close square bracket'], 'rb', { closer: true, ch: ']' });
def(['open brace', 'left brace', 'open curly', 'open curly brace'], 'lc', { atom: true, open: '\\{' });
def(['close brace', 'right brace', 'close curly', 'close curly brace'], 'rc', { closer: true, ch: '\\}' });
def(['open absolute value', 'begin absolute value', 'open absolute', 'left bar'], 'absopen', { atom: true, open: '|' });
def(['close absolute value', 'end absolute value', 'close absolute', 'right bar'], 'absclose', { closer: true, ch: '|' });
def(['open norm', 'begin norm'], 'normopen', { atom: true, open: '\\lVert' });
def(['close norm', 'end norm'], 'normclose', { closer: true, ch: '\\rVert' });
def(['open angle', 'open angle bracket', 'left angle'], 'angleopen', { atom: true, open: '\\langle' });
def(['close angle', 'close angle bracket', 'right angle'], 'angleclose', { closer: true, ch: '\\rangle' });
def(['begin', 'quantity', 'start group', 'begin group', 'start quantity'], 'begin', { atom: true, sp: 'begin' });
def(['end', 'end quantity', 'end group', 'stop group', 'end begin'], 'end', { closer: true, endlike: true });
def(['end root', 'end square root'], 'endroot', { closer: true, endlike: true });
def(['end power', 'end exponent'], 'endpower', { closer: true, endlike: true });
def(['end fraction', 'end denominator'], 'endfrac', { closer: true, endlike: true });
def(['end matrix', 'end cases', 'end determinant', 'exit matrix', 'close matrix', 'done matrix', 'finish matrix', 'end vector', 'exit cases', 'close cases'], 'endmatrix', { closer: true, endlike: true });
def(['next', 'next column', 'tab'], 'next', { closer: true });
def(['row', 'next row', 'new row'], 'row', { closer: true });

// big specials
def(['square root of', 'square root', 'root of'], 'sqrt', { atom: true, sp: 'sqrt' });
def(['cube root of', 'cube root'], 'cbrt', { atom: true, sp: 'sqrt', idx: '3' });
def(['fourth root of', 'fourth root'], 'qrt', { atom: true, sp: 'sqrt', idx: '4' });
def(['nth root of', 'nth root'], 'nrt', { atom: true, sp: 'sqrt', idx: 'n' });
def(['root'], 'root', { atom: true, sp: 'nroot' });
def(['fraction'], 'frac', { atom: true, sp: 'frac' });
const bigint = (ph: string[], n: string, t: string) => def(ph, n, { atom: true, sp: 'int', tex: t });
bigint(['integral', 'integrate', 'the integral', 'antiderivative'], 'int', '\\int');
bigint(['double integral'], 'iint', '\\iint'); bigint(['triple integral'], 'iiint', '\\iiint');
bigint(['contour integral', 'closed integral', 'closed loop integral', 'loop integral'], 'oint', '\\oint');
bigint(['line integral'], 'lint', '\\int'); bigint(['surface integral'], 'sint', '\\iint');
def(['summation', 'sum'], 'sum', { atom: true, sp: 'bigop', tex: '\\sum' });
def(['product of terms', 'big product'], 'prod', { atom: true, sp: 'bigop', tex: '\\prod' });
def(['limit', 'lim'], 'lim', { atom: true, sp: 'lim' });
def(['derivative of', 'derivative'], 'deriv', { atom: true, sp: 'deriv', cmd: '\\mathrm{d}', order: 1 });
def(['second derivative of', 'second derivative'], 'deriv2', { atom: true, sp: 'deriv', cmd: '\\mathrm{d}', order: 2 });
def(['partial derivative of', 'partial derivative'], 'pderiv', { atom: true, sp: 'deriv', cmd: '\\partial', order: 1 });
def(['second partial derivative of', 'second partial derivative'], 'pderiv2', { atom: true, sp: 'deriv', cmd: '\\partial', order: 2 });
def(['with respect to', 'wrt', 'with regard to', 'respect to'], 'wrt', {});
def(['partial'], 'partial', { atom: true, sp: 'partial' });
const mat = (ph: string[], n: string, env: string) => def(ph, n, { atom: true, sp: 'matrix', env });
mat(['matrix', 'bracket matrix', 'begin matrix'], 'matrix', 'bmatrix');
mat(['paren matrix', 'parenthesis matrix', 'round matrix'], 'pmatrix', 'pmatrix');
mat(['determinant matrix', 'det matrix', 'begin determinant'], 'vmatrix', 'vmatrix');
mat(['cases', 'piecewise', 'begin cases'], 'cases', 'cases');
def(['by'], 'by', {});
def(['from'], 'from', {});
def(['to'], 'to', {});
def(['of'], 'of', {});
def(['as'], 'as', {});
def(['point'], 'point', {});
def(['text', 'words'], 'text', {});
def(['capital', 'big'], 'capital', { atom: true, sp: 'style', style: 'cap' });
def(['bold', 'vector', 'bold vector'], 'bold', { atom: true, sp: 'style', style: '\\mathbf' });
def(['vec', 'arrow vector'], 'vecc', { atom: true, sp: 'style', style: '\\vec' });
def(['unit vector'], 'uvec', { atom: true, sp: 'style', style: '\\hat' });
def(['blackboard', 'double struck'], 'bb', { atom: true, sp: 'style', style: '\\mathbb' });
def(['script', 'calligraphic'], 'cal', { atom: true, sp: 'style', style: '\\mathcal' });
def(['absolute value of', 'magnitude of', 'modulus of'], 'abs', { atom: true, sp: 'delim', l: '\\left|', r: '\\right|' });
def(['norm of'], 'norm', { atom: true, sp: 'delim', l: '\\left\\lVert ', r: '\\right\\rVert' });
def(['floor of'], 'floor', { atom: true, sp: 'delim', l: '\\left\\lfloor ', r: '\\right\\rfloor' });
def(['ceiling of'], 'ceil', { atom: true, sp: 'delim', l: '\\left\\lceil ', r: '\\right\\rceil' });

// functions
const fn = (ph: string[], n: string, t: string, extra?: KwProps) => def(ph, n, Object.assign({ atom: true, func: true, tex: t }, extra || {}));
fn(['sine', 'sin', 'sign', 'sin of', 'sign of', 'sinn', 'sinus'], 'sin', '\\sin'); fn(['cosine', 'cos', 'cosign', 'co sign', 'co sine', 'coz', 'cosine of'], 'cos', '\\cos'); fn(['tangent', 'tan', 'tan gent'], 'tan', '\\tan');
fn(['secant', 'sec'], 'sec', '\\sec'); fn(['cosecant', 'csc'], 'csc', '\\csc'); fn(['cotangent', 'cot'], 'cot', '\\cot');
fn(['hyperbolic sine', 'sinh', 'sinch', 'shine'], 'sinh', '\\sinh'); fn(['hyperbolic cosine', 'cosh'], 'cosh', '\\cosh');
fn(['hyperbolic tangent', 'tanh'], 'tanh', '\\tanh');
fn(['arc sine', 'arcsine', 'arcsin', 'inverse sine', 'arc sign', 'arcsign', 'inverse sign'], 'asin', '\\arcsin'); fn(['arc cosine', 'arccosine', 'arccos', 'inverse cosine'], 'acos', '\\arccos');
fn(['arc tangent', 'arctangent', 'arctan', 'inverse tangent'], 'atan', '\\arctan');
fn(['natural log', 'natural logarithm', 'ln', 'l n', 'el en'], 'ln', '\\ln', { termArg: true }); fn(['log', 'logarithm'], 'log', '\\log', { termArg: true });
fn(['exp', 'exponential of'], 'exp', '\\exp', { termArg: true });
fn(['determinant of', 'det', 'determinant'], 'det', '\\det'); fn(['trace of', 'trace'], 'tr', '\\operatorname{tr}');
fn(['rank of', 'rank'], 'rank', '\\operatorname{rank}'); fn(['dimension of', 'dim'], 'dim', '\\dim');
fn(['kernel of', 'kernel'], 'ker', '\\ker'); fn(['null space of'], 'null', '\\operatorname{null}'); fn(['span of', 'span'], 'span', '\\operatorname{span}');
fn(['max', 'maximum of', 'maximum'], 'max', '\\max'); fn(['min', 'minimum of', 'minimum'], 'min', '\\min');
fn(['supremum of', 'sup'], 'sup', '\\sup'); fn(['infimum of'], 'infm', '\\inf');
fn(['gcd', 'greatest common divisor of'], 'gcd', '\\gcd'); fn(['argument of', 'arg'], 'arg', '\\arg');
fn(['real part of', 'real part'], 're', '\\operatorname{Re}'); fn(['imaginary part of', 'imaginary part'], 'im', '\\operatorname{Im}');
fn(['signum of', 'sgn'], 'sgn', '\\operatorname{sgn}'); fn(['diag', 'diagonal of'], 'diag', '\\operatorname{diag}');
fn(['gradient of', 'grad'], 'grad', '\\nabla', { bare: true });
fn(['divergence of', 'div of'], 'divg', '\\nabla\\cdot', { bare: true });
fn(['curl of', 'curl'], 'curl', '\\nabla\\times', { bare: true });
fn(['laplacian of'], 'lap', '\\nabla^{2}', { bare: true });
fn(['laplace transform of', 'laplace of'], 'laplace', '\\mathcal{L}', { brace: true });
fn(['inverse laplace transform of', 'inverse laplace of'], 'ilaplace', '\\mathcal{L}^{-1}', { brace: true });
fn(['fourier transform of', 'fourier of'], 'fourier', '\\mathcal{F}', { brace: true });
fn(['inverse fourier transform of'], 'ifourier', '\\mathcal{F}^{-1}', { brace: true });
def(['log base'], 'logbase', { atom: true, func: true, tex: '\\log', logbase: true, termArg: true });

const GREEK = ['alpha','beta','gamma','delta','epsilon','zeta','eta','theta','iota','kappa','lambda','mu','nu','xi','pi','rho','sigma','tau','upsilon','phi','chi','psi','omega'];
const GREEK_UP: Record<string, string> = { gamma:'\\Gamma', delta:'\\Delta', theta:'\\Theta', lambda:'\\Lambda', xi:'\\Xi', pi:'\\Pi', sigma:'\\Sigma', upsilon:'\\Upsilon', phi:'\\Phi', psi:'\\Psi', omega:'\\Omega' };
const GALIAS: Record<string, string> = { lamda:'lambda', mew:'mu', moo:'mu', fi:'phi', fie:'phi', fye:'phi', fee:'phi', bye:'phi', thigh:'phi', thy:'phi', fy:'phi', pie:'pi',
  sigh:'psi', psy:'psi', sai:'psi', zai:'xi', ksi:'xi', ksai:'xi', knew:'nu', new:'nu', kai:'chi', kye:'chi', ki:'chi', tao:'tau', tow:'tau',
  alfa:'alpha', bayta:'beta', baita:'beta', zayta:'zeta', zeta:'zeta', ayta:'eta', eata:'eta', thayta:'theta', tayta:'theta', capa:'kappa', roe:'rho', ro:'rho', omiga:'omega', epsilon:'epsilon' };
const UNI: Record<string, [string, boolean]> = {};
{ const arr = 'α alpha β beta γ gamma δ delta ε epsilon ζ zeta η eta θ theta ι iota κ kappa λ lambda μ mu ν nu ξ xi π pi ρ rho σ sigma τ tau υ upsilon φ phi ϕ phi χ chi ψ psi ω omega'.split(' '); for (let i = 0; i < arr.length; i += 2) { UNI[arr[i]] = [arr[i + 1], false]; UNI[arr[i].toUpperCase()] = [arr[i + 1], true]; } }
const LALIAS: Record<string, string> = { ex:'x', why:'y', zee:'z', zed:'z', jay:'j', kay:'k', tee:'t', bee:'b', nth:'n' };
const NUMW: Record<string, number> = { zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19, twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90 };
const ORD: Record<string, number> = { first:1, second:2, third:3, fourth:4, fifth:5, sixth:6, seventh:7, eighth:8, ninth:9, tenth:10 };
const FILLER = new Set(['the', 'is', 'are', 'then', 'so', 'that', 'um', 'uh']);

// ---- Physics, thermodynamics, astrodynamics, aerodynamics library
const sym = (ph: string[], n: string, t: string) => def(ph, n, { atom: true, atomTex: t, kind: 'sym' });
const eq = (ph: string[], n: string, t: string) => def(ph, n, { atom: true, atomTex: t, kind: 'eq' });
const un = (ph: string[], n: string, t: string) => def(ph, n, { post: 'raw', arg: '\\,' + t });

// constants and named quantities
sym(['gravitational parameter', 'standard gravitational parameter', 'mu of the planet'], 'phy_mu', '\\mu');
sym(['gravitational constant', 'big g'], 'phy_G', 'G');
sym(['universal gas constant'], 'phy_Ru', 'R_u');
sym(['specific gas constant', 'gas constant'], 'phy_R', 'R');
sym(['boltzmann constant'], 'phy_kB', 'k_B');
sym(['planck constant', 'plancks constant'], 'phy_h', 'h');
sym(['reduced planck constant', 'h bar'], 'phy_hbar', '\\hbar');
sym(['speed of light'], 'phy_c', 'c');
sym(['stefan boltzmann constant'], 'phy_sigma', '\\sigma');
sym(['avogadro number', 'avogadros number'], 'phy_NA', 'N_A');
sym(['standard gravity', 'sea level gravity'], 'phy_g0', 'g_0');
sym(['earth radius', 'radius of earth'], 'phy_RE', 'R_E');
sym(['earth mass', 'mass of earth'], 'phy_ME', 'M_E');
sym(['sun mass', 'solar mass'], 'phy_Msun', 'M_\\odot');
sym(['permittivity of free space', 'vacuum permittivity'], 'phy_eps0', '\\varepsilon_0');
sym(['permeability of free space', 'vacuum permeability'], 'phy_mu0', '\\mu_0');
sym(['mach number'], 'phy_M', 'M');
sym(['reynolds number'], 'phy_Re', '\\mathrm{Re}');
sym(['prandtl number'], 'phy_Pr', '\\mathrm{Pr}');
sym(['nusselt number'], 'phy_Nu', '\\mathrm{Nu}');
sym(['froude number'], 'phy_Fr', '\\mathrm{Fr}');
sym(['lift coefficient'], 'phy_CL', 'C_L');
sym(['drag coefficient'], 'phy_CD', 'C_D');
sym(['moment coefficient'], 'phy_CM', 'C_M');
sym(['pressure coefficient'], 'phy_Cp', 'C_p');
sym(['specific heat ratio', 'ratio of specific heats', 'heat capacity ratio'], 'phy_gamma', '\\gamma');
sym(['specific heat at constant pressure', 'c sub p', 'cp'], 'phy_cp', 'c_p');
sym(['specific heat at constant volume', 'c sub v', 'cv'], 'phy_cv', 'c_v');
sym(['specific impulse'], 'phy_Isp', 'I_{sp}');
sym(['delta v', 'delta vee'], 'phy_dv', '\\Delta v');
sym(['mass flow rate'], 'phy_mdot', '\\dot{m}');
sym(['heat transfer rate', 'heat rate'], 'phy_Qdot', '\\dot{Q}');
sym(['enthalpy'], 'phy_H', 'H'); sym(['specific enthalpy'], 'phy_hs', 'h');
sym(['entropy'], 'phy_S', 'S'); sym(['specific entropy'], 'phy_s', 's');
sym(['internal energy'], 'phy_U', 'U'); sym(['gibbs free energy'], 'phy_Gf', 'G');
sym(['thermal conductivity'], 'phy_k', 'k'); sym(['thermal diffusivity'], 'phy_alpha', '\\alpha');
sym(['dynamic viscosity'], 'phy_visc', '\\mu'); sym(['kinematic viscosity'], 'phy_nu', '\\nu');
sym(['dynamic pressure'], 'phy_q', 'q'); sym(['free stream', 'freestream'], 'phy_inf', '_{\\infty}');
sym(['semi major axis', 'semimajor axis'], 'ast_a', 'a'); sym(['eccentricity'], 'ast_e', 'e');
sym(['true anomaly'], 'ast_nu', '\\nu'); sym(['eccentric anomaly'], 'ast_E', 'E'); sym(['mean anomaly'], 'ast_M', 'M');
sym(['argument of periapsis', 'argument of perigee'], 'ast_w', '\\omega');
sym(['right ascension of the ascending node', 'right ascension of ascending node', 'raan'], 'ast_Om', '\\Omega');
sym(['inclination'], 'ast_i', 'i'); sym(['orbital period'], 'ast_T', 'T');
sym(['specific angular momentum'], 'ast_h', '\\mathbf{h}'); sym(['specific orbital energy'], 'ast_en', '\\varepsilon');
sym(['periapsis radius', 'perigee radius'], 'ast_rp', 'r_p'); sym(['apoapsis radius', 'apogee radius'], 'ast_ra', 'r_a');
sym(['escape velocity'], 'ast_vesc', 'v_{esc}'); sym(['circular velocity', 'circular orbit velocity'], 'ast_vc', 'v_c');
sym(['semi latus rectum'], 'ast_p', 'p');

// units
un(['kelvin', 'kelvins'], 'u_K', '\\mathrm{K}'); un(['pascals', 'pascal'], 'u_Pa', '\\mathrm{Pa}');
un(['kilopascals'], 'u_kPa', '\\mathrm{kPa}'); un(['megapascals'], 'u_MPa', '\\mathrm{MPa}');
un(['kilograms', 'kilogram'], 'u_kg', '\\mathrm{kg}'); un(['grams'], 'u_g', '\\mathrm{g}');
un(['kilometers', 'kilometres'], 'u_km', '\\mathrm{km}'); un(['millimeters'], 'u_mm', '\\mathrm{mm}'); un(['centimeters'], 'u_cm', '\\mathrm{cm}');
un(['kilometers per second'], 'u_kms', '\\mathrm{km/s}'); un(['meters per second', 'metres per second'], 'u_ms', '\\mathrm{m/s}');
un(['meters per second squared'], 'u_ms2', '\\mathrm{m/s^{2}}'); un(['kilometers per hour'], 'u_kmh', '\\mathrm{km/h}');
un(['radians'], 'u_rad', '\\mathrm{rad}'); un(['radians per second'], 'u_rads', '\\mathrm{rad/s}');
un(['degrees celsius'], 'u_C', '{}^{\\circ}\\mathrm{C}'); un(['degrees fahrenheit'], 'u_F', '{}^{\\circ}\\mathrm{F}'); un(['degrees kelvin'], 'u_Kd', '\\mathrm{K}');
un(['kilojoules'], 'u_kJ', '\\mathrm{kJ}'); un(['megajoules'], 'u_MJ', '\\mathrm{MJ}');
un(['kilowatts'], 'u_kW', '\\mathrm{kW}'); un(['megawatts'], 'u_MW', '\\mathrm{MW}');
un(['kilonewtons'], 'u_kN', '\\mathrm{kN}'); un(['newton meters'], 'u_Nm', '\\mathrm{N\\cdot m}');
un(['joules per kilogram kelvin'], 'u_JkgK', '\\mathrm{J/(kg\\cdot K)}'); un(['joules per kilogram'], 'u_Jkg', '\\mathrm{J/kg}');
un(['kilograms per cubic meter'], 'u_rho', '\\mathrm{kg/m^{3}}'); un(['kilohertz'], 'u_kHz', '\\mathrm{kHz}'); un(['megahertz'], 'u_MHz', '\\mathrm{MHz}');
un(['gigahertz'], 'u_GHz', '\\mathrm{GHz}'); un(['milliseconds'], 'u_ms_t', '\\mathrm{ms}'); un(['microseconds'], 'u_us', '\\mu\\mathrm{s}');
un(['minutes'], 'u_min', '\\mathrm{min}'); un(['hours'], 'u_hr', '\\mathrm{h}'); un(['feet'], 'u_ft', '\\mathrm{ft}');
un(['pounds'], 'u_lb', '\\mathrm{lb}'); un(['miles'], 'u_mi', '\\mathrm{mi}'); un(['knots'], 'u_kn', '\\mathrm{kn}');
un(['decibels'], 'u_dB', '\\mathrm{dB}'); un(['astronomical units'], 'u_AU', '\\mathrm{AU}'); un(['liters'], 'u_L', '\\mathrm{L}');
un(['milliamps'], 'u_mA', '\\mathrm{mA}'); un(['millivolts'], 'u_mV', '\\mathrm{mV}'); un(['kilovolts'], 'u_kV', '\\mathrm{kV}');
un(['microfarads'], 'u_uF', '\\mu\\mathrm{F}'); un(['millihenries'], 'u_mH', '\\mathrm{mH}'); un(['megaohms', 'mega ohms'], 'u_Mohm', '\\mathrm{M}\\Omega');

// named equations
eq(['ideal gas law'], 'eq_ideal', 'P V = n R T');
eq(['ideal gas law per unit mass', 'specific ideal gas law'], 'eq_ideal2', 'P = \\rho R T');
eq(['first law of thermodynamics', 'first law'], 'eq_first', '\\Delta U = Q - W');
eq(['second law of thermodynamics', 'second law'], 'eq_second', '\\mathrm{d}S \\ge \\frac{\\delta Q}{T}');
eq(['isentropic relation', 'isentropic temperature relation'], 'eq_isen', '\\frac{T_2}{T_1} = \\left(\\frac{P_2}{P_1}\\right)^{\\frac{\\gamma - 1}{\\gamma}}');
eq(['carnot efficiency'], 'eq_carnot', '\\eta = 1 - \\frac{T_C}{T_H}');
eq(['enthalpy definition'], 'eq_enth', 'H = U + P V');
eq(['gibbs equation', 'gibbs free energy equation'], 'eq_gibbs', 'G = H - T S');
eq(['polytropic process', 'polytropic relation'], 'eq_poly', 'P V^{n} = \\text{const}');
eq(['specific heat relation', 'mayer relation'], 'eq_mayer', 'c_p - c_v = R');
eq(['entropy change ideal gas'], 'eq_ds', '\\Delta s = c_p \\ln\\frac{T_2}{T_1} - R \\ln\\frac{P_2}{P_1}');
eq(['rocket equation', 'tsiolkovsky equation', 'tsiolkovsky rocket equation'], 'eq_rocket', '\\Delta v = I_{sp} g_0 \\ln\\frac{m_0}{m_f}');
eq(['thrust equation'], 'eq_thrust', 'F = \\dot{m} v_e + \\left(p_e - p_\\infty\\right) A_e');
eq(['vis viva equation', 'vis viva'], 'eq_visviva', 'v^{2} = \\mu\\left(\\frac{2}{r} - \\frac{1}{a}\\right)');
eq(['orbital period equation', 'period of an orbit'], 'eq_period', 'T = 2\\pi\\sqrt{\\frac{a^{3}}{\\mu}}');
eq(['escape velocity equation'], 'eq_esc', 'v_{esc} = \\sqrt{\\frac{2\\mu}{r}}');
eq(['circular orbit equation'], 'eq_circ', 'v_c = \\sqrt{\\frac{\\mu}{r}}');
eq(['hohmann transfer', 'hohmann delta v'], 'eq_hohmann', '\\Delta v_1 = \\sqrt{\\frac{\\mu}{r_1}}\\left(\\sqrt{\\frac{2 r_2}{r_1 + r_2}} - 1\\right)');
eq(['kepler third law', 'keplers third law'], 'eq_kep3', 'T^{2} = \\frac{4\\pi^{2}}{\\mu} a^{3}');
eq(['kepler equation', 'keplers equation'], 'eq_kepe', 'M = E - e \\sin E');
eq(['orbit equation', 'conic equation'], 'eq_orbit', 'r = \\frac{p}{1 + e \\cos\\nu}');
eq(['lift equation'], 'eq_lift', 'L = \\frac{1}{2}\\rho v^{2} S C_L');
eq(['drag equation'], 'eq_drag', 'D = \\frac{1}{2}\\rho v^{2} S C_D');
eq(['bernoulli equation', 'bernoullis equation'], 'eq_bern', 'P + \\frac{1}{2}\\rho v^{2} + \\rho g h = \\text{const}');
eq(['continuity equation', 'mass conservation'], 'eq_cont', '\\rho_1 A_1 v_1 = \\rho_2 A_2 v_2');
eq(['speed of sound equation', 'speed of sound formula'], 'eq_sos', 'a = \\sqrt{\\gamma R T}');
eq(['mach number definition'], 'eq_mach', 'M = \\frac{v}{a}');
eq(['reynolds number definition'], 'eq_re', '\\mathrm{Re} = \\frac{\\rho v L}{\\mu}');
eq(['dynamic pressure definition'], 'eq_q', 'q = \\frac{1}{2}\\rho v^{2}');
eq(['stagnation temperature relation'], 'eq_t0', '\\frac{T_0}{T} = 1 + \\frac{\\gamma - 1}{2} M^{2}');
eq(['stagnation pressure relation'], 'eq_p0', '\\frac{P_0}{P} = \\left(1 + \\frac{\\gamma - 1}{2} M^{2}\\right)^{\\frac{\\gamma}{\\gamma - 1}}');
eq(['navier stokes equation', 'navier stokes'], 'eq_ns', '\\rho\\left(\\frac{\\partial \\mathbf{v}}{\\partial t} + \\mathbf{v}\\cdot\\nabla\\mathbf{v}\\right) = -\\nabla p + \\mu\\nabla^{2}\\mathbf{v} + \\mathbf{f}');
eq(['newton second law', 'newtons second law'], 'eq_n2', '\\mathbf{F} = m\\mathbf{a}');
eq(['law of gravitation', 'newtons law of gravitation', 'universal gravitation'], 'eq_grav', 'F = \\frac{G m_1 m_2}{r^{2}}');
eq(['kinetic energy'], 'eq_ke', 'KE = \\frac{1}{2} m v^{2}');
eq(['potential energy'], 'eq_pe', 'PE = m g h');
eq(['momentum definition'], 'eq_mom', '\\mathbf{p} = m\\mathbf{v}');
eq(['angular momentum definition'], 'eq_L', '\\mathbf{L} = \\mathbf{r}\\times\\mathbf{p}');
eq(['torque definition'], 'eq_tau', '\\boldsymbol{\\tau} = \\mathbf{r}\\times\\mathbf{F}');
eq(['heat equation'], 'eq_heat', '\\frac{\\partial T}{\\partial t} = \\alpha\\nabla^{2} T');
eq(['fourier law', 'fouriers law'], 'eq_fourier', '\\mathbf{q} = -k\\nabla T');
eq(['stefan boltzmann law'], 'eq_sb', 'q = \\varepsilon\\sigma T^{4}');
eq(['newton law of cooling', 'newtons law of cooling'], 'eq_cool', 'q = h A\\left(T_s - T_\\infty\\right)');
eq(['wave equation'], 'eq_wave', '\\frac{\\partial^{2} u}{\\partial t^{2}} = c^{2}\\nabla^{2} u');
eq(['schrodinger equation'], 'eq_schro', 'i\\hbar\\frac{\\partial\\psi}{\\partial t} = \\hat{H}\\psi');
eq(['mass energy equivalence', 'einstein mass energy'], 'eq_emc', 'E = m c^{2}');
eq(['ohms law', 'ohm law'], 'eq_ohm', 'V = I R');
eq(['power equation electrical'], 'eq_pow', 'P = V I');

un(['kilometers per second squared'], 'u_kms2', '\\mathrm{km/s^{2}}');
un(['kilometers cubed per second squared'], 'u_mu', '\\mathrm{km^{3}/s^{2}}');
un(['meters squared'], 'u_m2', '\\mathrm{m^{2}}'); un(['meters cubed'], 'u_m3', '\\mathrm{m^{3}}');
const qv = (ph: string[], n: string, t: string) => def(ph, n, { atom: true, atomTex: t, kind: 'var', callable: true });
qv(['temperature'], 'q_T', 'T'); qv(['pressure'], 'q_P', 'P'); qv(['density'], 'q_rho', '\\rho'); qv(['volume'], 'q_V', 'V');
qv(['velocity'], 'q_v', 'v'); qv(['acceleration'], 'q_a', 'a'); qv(['force'], 'q_F', 'F'); qv(['energy'], 'q_E', 'E');
qv(['mass'], 'q_m', 'm'); qv(['time'], 'q_t', 't'); qv(['radius'], 'q_r', 'r'); qv(['altitude'], 'q_h', 'h');
qv(['thrust'], 'q_Th', 'T'); qv(['weight'], 'q_W', 'W'); qv(['lift'], 'q_L', 'L'); qv(['drag'], 'q_D', 'D');
qv(['heat'], 'q_Q', 'Q'); qv(['angle of attack'], 'q_aoa', '\\alpha'); qv(['sideslip angle'], 'q_beta', '\\beta');
qv(['wing area'], 'q_S', 'S'); qv(['wingspan'], 'q_b', 'b'); qv(['chord'], 'q_c', 'c'); qv(['aspect ratio'], 'q_AR', '\\mathrm{AR}');
const USYM: Record<string, string> = { '√':'sqrt','∫':'int','∑':'sum','∏':'prod','∞':'inf','±':'pm','∓':'mp','×':'times','÷':'div','·':'dotprod','⋅':'dotprod','≤':'le','≥':'ge','≠':'neq',
  '≈':'approx','∂':'partial','∇':'nabla','°':'deg','→':'arrow','⇒':'implies','∈':'in','∉':'notin','∪':'cup','∩':'cap','²':'sq','³':'cu','∝':'propto',
  '≡':'equiv','⊂':'subset','∀':'forall','∃':'exists','∴':'therefore','−':'minus','–':'minus','≪':'ll','≫':'gg','%':'pct','∮':'oint','∬':'iint','∭':'iiint' };
const SYM: Record<string, string> = { '+':'plus', '-':'minus', '=':'eq', '<':'lt', '>':'gt', '(':'lp', ')':'rp', '[':'lb', ']':'rb', '{':'lc', '}':'rc',
  ',':'comma', ';':'semi', ':':'colon', '!':'fact', '^':'pow', '/':'over', '*':'times', "'":'prime' };

function varTok(v: string, src: string): Token { return { k: 'var', v, tex: v, letter: true, src }; }
function greekTok(name: string, up: boolean, src: string): Token { return { k: 'var', v: name, tex: up ? GREEK_UP[name] : '\\' + name, letter: true, greek: true, src }; }
function wordTok(r: string, keep?: boolean): Token {
  let lower = r.toLowerCase();
  if (NUMW[lower] !== undefined) return { k: 'num', v: String(NUMW[lower]), src: r, word: true };
  if (GALIAS[lower]) lower = GALIAS[lower];
  if (GREEK.includes(lower)) return greekTok(lower, !!(keep && r[0] !== r[0].toLowerCase() && GREEK_UP[lower]), r);
  if (lower === 'omicron') return varTok('o', r);
  if (LALIAS[lower]) return varTok(LALIAS[lower], r);
  let m = lower.match(/^d([xyzturvwspqnk])$/);
  if (m) return { k: 'diff', v: '', tex: m[1], src: r };
  m = r.match(/^d([A-Z])$/);
  if (m && keep) return { k: 'diff', v: '', tex: m[1], src: r };
  if (lower === 'da') return { k: 'diff', v: '', tex: 'A', src: r };
  m = lower.match(/^d(theta|phi|omega|tau|rho|lambda|mu|alpha|beta|gamma|sigma|psi|xi|eta)$/);
  if (m) return { k: 'diff', v: '', tex: '\\' + m[1], src: r };
  if (/^[A-Za-z]$/.test(r)) return varTok(keep ? r : lower, r);
  return { k: 'word', v: '', src: r };
}

function tokenize(text: string, opts: ConvertOpts = {}): Token[] {
  let s = text.replace(/[.?!]+\s*$/, '');
  for (let n = 0; n < 3; n++) s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  const raw = s.match(/\d+(?:\.\d+)?|[A-Za-z]+(?:'[A-Za-z]+)?|[-+=<>()\[\]{}|,;:!^\/*']|\S/g) || [];
  const toks: Token[] = [];
  for (let i = 0; i < raw.length;) {
    const r = raw[i];
    if (/^\d/.test(r)) { toks.push({ k: 'num', v: r, src: r }); i++; continue; }
    if (UNI[r]) { toks.push(greekTok(UNI[r][0], !!(UNI[r][1] && GREEK_UP[UNI[r][0]]), r)); i++; continue; }
    if (!/^[A-Za-z]/.test(r)) {
      if (USYM[r]) toks.push({ k: 'kw', v: USYM[r], src: r });
      else if (SYM[r]) toks.push({ k: 'kw', v: SYM[r], src: r });
      else if (r === '|') toks.push({ k: 'kw', v: 'comma', src: r, vbar: true });
      else toks.push({ k: 'word', v: '', src: r });
      i++; continue;
    }
    let matched = false;
    for (let n = Math.min(8, raw.length - i); n >= 1 && !matched; n--) {
      const win = raw.slice(i, i + n);
      if (!win.every(w => /^[A-Za-z']+$/.test(w))) continue;
      const key = win.join(' ').toLowerCase();
      if (PH[key]) {
        if (PH[key] === 'text') {
          let j = i + n; const words: string[] = [];
          while (j < raw.length && raw[j].toLowerCase() !== 'end') words.push(raw[j++]);
          if (j < raw.length) { j++; if (raw[j] && raw[j].toLowerCase() === 'text') j++; }
          toks.push({ k: 'textlit', v: '', src: words.join(' ') });
          i = j; matched = true; break;
        }
        toks.push({ k: 'kw', v: PH[key], src: key }); i += n; matched = true;
      }
    }
    if (matched) continue;
    if (FILLER.has(r.toLowerCase())) { i++; continue; }
    toks.push(wordTok(r, opts.keepCase)); i++;
  }
  // post-pass
  const out: Token[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], p = out[out.length - 1];
    // decimals: num point digits
    if (t.k === 'kw' && t.v === 'point' && p && p.k === 'num' && toks[i + 1] && toks[i + 1].k === 'num') {
      let dec = ''; let j = i + 1;
      while (toks[j] && toks[j].k === 'num' && /^\d+$/.test(toks[j].v)) { dec += toks[j].v; j++; }
      if (dec) { p.v = p.v + '.' + dec; i = j - 1; continue; }
    }
    // ordinal exponents / nth after "to the"
    if (t.k === 'word' && ORD[t.src.toLowerCase()] && p && p.k === 'kw' && (p.v === 'pow' || p.v === 'powof')) {
      out.push({ k: 'num', v: String(ORD[t.src.toLowerCase()]), src: t.src }); continue;
    }
    // "R by C matrix"
    if (t.k === 'num' && toks[i + 1] && toks[i + 1].k === 'kw' && toks[i + 1].v === 'by' && toks[i + 2] && toks[i + 2].k === 'num'
        && toks[i + 3] && toks[i + 3].k === 'kw' && KW[toks[i + 3].v] && KW[toks[i + 3].v].sp === 'matrix' && toks[i + 3].v !== 'cases') {
      out.push({ k: 'kw', v: toks[i + 3].v, src: 'matrix', dims: [+t.v, +toks[i + 2].v] }); i += 3; continue;
    }
    // tens + units: "twenty one"
    if (t.k === 'num' && p && p.k === 'num' && /^[2-9]0$/.test(p.v) && /^[1-9]$/.test(t.v) && p.word && t.word) { p.v = String(+p.v + +t.v); continue; }
    out.push(t);
  }
  return out;
}
class Parser {
  t: Token[]; i = 0; stops: Set<string>[] = [new Set()]; inInt = 0; guard = 0;
  constructor(toks: Token[]) { this.t = toks; }
  peek(o = 0): Token | null { return this.t[this.i + o] || null; }
  kwOf(tok: Token | null): KwDef | null { return tok && tok.k === 'kw' ? KW[tok.v] : null; }
  isKw(tok: Token | null, name: string) { return !!tok && tok.k === 'kw' && tok.v === name; }
  stopped(name: string) { return this.stops[this.stops.length - 1].has(name); }
  isStop(tok: Token | null) { return !!tok && tok.k === 'kw' && this.stopped(tok.v); }
  isCloser(tok: Token | null) { const d = this.kwOf(tok); return !!(d && d.closer); }
  withStops<T>(names: string[], fn: () => T): T { this.stops.push(new Set(names)); try { return fn(); } finally { this.stops.pop(); } }
  tick() { if (++this.guard > 200000) throw new Error('parser loop'); }

  startsAtom(tok: Token | null) {
    if (!tok) return false;
    if (tok.k === 'num' || tok.k === 'var' || tok.k === 'word' || tok.k === 'diff' || tok.k === 'textlit') return true;
    if (tok.k === 'kw') { if (this.isStop(tok)) return false; const d = KW[tok.v]; return !!(d && d.atom); }
    return false;
  }
  isDiffBreak(tok: Token | null, nxt: Token | null) {
    if (!this.inInt || !tok) return false;
    if (tok.k === 'diff') return true;
    return tok.k === 'var' && tok.v === 'd' && !!nxt && nxt.k === 'var';
  }
  aheadEnd(name: string) {
    let depth = 0;
    for (let j = this.i; j < this.t.length; j++) {
      const tk = this.t[j]; if (tk.k !== 'kw') continue;
      const d = KW[tk.v];
      if (d.open) depth++;
      else if (d.closer && !d.endlike) { if (--depth < 0) return false; }
      else if (tk.v === name) return true;
    }
    return false;
  }
  consumeEnd() { const d = this.kwOf(this.peek()); if (d && d.endlike) this.i++; }

  joinItems(items: Item[]) {
    let s = '';
    for (const it of items) {
      if (it.op) s += ' ' + it.tex + ' ';
      else s += (s && !s.endsWith(' ') ? ' ' : '') + it.tex;
    }
    return s.trim();
  }

  // ---- expression levels
  parseExpr(): string {
    let out = '';
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (!tk || this.isCloser(tk) || this.isStop(tk)) break;
      const d = this.kwOf(tk);
      if (d && d.rel) { this.i++; out += d.rel; continue; }
      const before = this.i;
      const s = this.parseSum();
      if (this.i === before) {
        const save = this.inInt; this.inInt = 0;
        const t0 = this.peek()!;
        let a: Item | null = null;
        if (t0.k === 'kw' && !KW[t0.v].atom) { this.i++; if (!['of', 'by', 'sub', 'pow', 'over'].includes(t0.v)) out += '\\text{' + t0.src + '} '; }
        else { a = this.parsePostfix(); if (a) out += a.tex + ' '; else this.i++; }
        this.inInt = save; continue;
      }
      out += s;
    }
    return out.trim();
  }
  parseSum(opts?: ParseOpts): string {
    let out = '', any = false;
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (!tk || this.isCloser(tk) || this.isStop(tk)) break;
      const d = this.kwOf(tk);
      if (d && d.add) {
        this.i++;
        out += out ? ' ' + d.add + ' ' : d.add + (d.add.length > 1 ? ' ' : '');
        const t = this.parseTerm(opts); if (t) out += t.tex;
        any = true; continue;
      }
      if (any) break;
      const t = this.parseTerm(opts); if (!t) break;
      out += t.tex; any = true;
    }
    return out;
  }
  parseTerm(opts?: ParseOpts): { tex: string; items?: Item[] } | null {
    opts = opts || {};
    let neg = false, signed = false;
    while (this.isKw(this.peek(), 'neg') || this.isKw(this.peek(), 'minus')) { this.i++; neg = !neg; signed = true; }
    let left = this.parseProduct(opts);
    for (;;) {
      const tk = this.peek(), d = this.kwOf(tk);
      if (!(d && d.sp === 'over') || this.isStop(tk) || !left.items.length) break;
      const save = this.i; this.i++;
      const right = this.parseProduct(opts);
      if (!right.items.length) { this.i = save; break; }
      left = tk!.v === 'choose' ? this.makeBinom(left, right) : this.makeFrac(left, right);
    }
    if (!left.items.length) return signed ? { tex: neg ? '-' : '' } : null;
    return { tex: (neg ? '-' : '') + left.tex, items: left.items };
  }
  makeFrac(l: Product, r: Product): Product {
    const isD = (it: Item | undefined) => !!it && (it.kind === 'diff' || it.kind === 'dpre');
    const k = l.items.findIndex(isD); let outside: Item[] = [], num = l.items;
    if (k > 0 && isD(r.items[0])) { outside = l.items.slice(0, k); num = l.items.slice(k); }
    const f = '\\frac{' + this.joinItems(num) + '}{' + r.tex + '}';
    const tex = outside.length ? this.joinItems(outside) + ' ' + f : f;
    return { items: [{ tex, kind: 'frac' }], tex };
  }
  makeBinom(l: Product, r: Product): Product { const tex = '\\binom{' + l.tex + '}{' + r.tex + '}'; return { items: [{ tex, kind: 'frac' }], tex }; }

  parseProduct(opts?: ParseOpts): Product {
    opts = opts || {};
    const items = [];
    for (;;) {
      this.tick();
      const tk = this.peek();
      if (!tk || this.isCloser(tk) || this.isStop(tk)) break;
      if (this.isDiffBreak(tk, this.peek(1))) break;
      const d = this.kwOf(tk);
      if (d && d.bin) {
        if (opts.implicitOnly || !items.length || items[items.length - 1].op) break;
        const nx = this.peek(1);
        if (!(this.startsAtom(nx) || this.isKw(nx, 'minus') || this.isKw(nx, 'neg'))) break;
        this.i++; items.push({ op: true, tex: d.bin });
        const a = this.parseSignedPostfix();
        if (!a) { items.pop(); break; }
        items.push(a); continue;
      }
      if (!this.startsAtom(tk)) break;
      const a = this.parsePostfix();
      if (!a) break;
      items.push(a);
    }
    return { items, tex: this.joinItems(items) };
  }
  parseSignedPostfix(popts?: { noRaw?: boolean }): Item | null {
    let neg = false;
    while (this.isKw(this.peek(), 'neg') || this.isKw(this.peek(), 'minus') || this.isKw(this.peek(), 'plus')) { if (!this.isKw(this.peek(), 'plus')) neg = !neg; this.i++; }
    const a = this.parsePostfix(popts);
    if (!a) return null;
    return neg ? Object.assign({}, a, { tex: '-' + a.tex }) : a;
  }
  // ---- postfix / primary
  addSup(a: Item, e: string): Item {
    const base = a.hasSup ? '{' + a.tex + '}' : a.tex;
    return Object.assign({}, a, { tex: base + '^{' + e + '}', hasSup: true });
  }
  addSub(a: Item, e: string): Item {
    const base = a.hasSub ? '{' + a.tex + '}' : a.tex;
    return Object.assign({}, a, { tex: base + '_{' + e + '}', hasSub: true });
  }
  parsePostfix(popts?: { noRaw?: boolean }): Item | null {
    popts = popts || {};
    let a = this.parsePrimary();
    if (!a) return null;
    for (;;) {
      this.tick();
      const tk = this.peek(); if (!tk || tk.k !== 'kw' || this.isStop(tk)) break;
      const d = KW[tk.v];
      if (tk.v === 'of' && a.callable) {
        this.i++;
        const args = this.parseCallArgs();
        a = { tex: a.tex + '\\left(' + args + '\\right)', kind: 'call' };
        continue;
      }
      if (d.sp === 'sub') { this.i++; a = this.addSub(a, this.parseSubArg()); continue; }
      if (d.sp === 'pow') { this.i++; a = this.addSup(a, this.parseExponent(a, d.long)); continue; }
      if (d.post) {
        if (popts.noRaw && d.post === 'raw') break;
        if (d.ambiguous && this.startsAtom(this.peek(1))) break;
        this.i++;
        if (d.post === 'sup') a = this.addSup(a, d.arg!);
        else if (d.post === 'raw') a = Object.assign({}, a, { tex: a.tex + d.arg, kind: 'post' });
        else if (d.post === 'prime') a = Object.assign({}, a.hasSup ? { tex: '{' + a.tex + '}' } : a, { tex: (a.hasSup ? '{' + a.tex + '}' : a.tex) + d.arg, hasSup: false });
        else if (d.post === 'accent') a = { tex: d.arg + '{' + a.tex + '}', kind: 'acc', callable: a.callable };
        continue;
      }
      break;
    }
    return a;
  }
  parseCallArgs(): string {
    return this.withStops([], () => {
      if (this.kwOf(this.peek())?.open) return this.parseDelim().inner;
      const args = this.parseTerm({ implicitOnly: false });
      let s = args ? args.tex : '';
      while (this.isKw(this.peek(), 'comma') && !this.peek()!.vbar) {
        const n1 = this.peek(1), n2 = this.peek(2);
        const simple = n1 && (n1.k === 'var' || n1.k === 'num');
        const ends = !n2 || this.isCloser(n2) || this.isKw(n2, 'comma') || this.isStop(n2);
        if (!(simple && ends)) break;
        this.i++; const t = this.parseTerm(); s += ',\\,' + (t ? t.tex : '');
      }
      return s;
    });
  }
  parseDelim(): { tex: string; inner: string } {
    const open = this.t[this.i]; this.i++;
    const od = KW[open.v] as KwDef & { open: string };
    const inner = this.withStops([], () => this.parseExpr());
    let close = od.open === '(' ? ')' : od.open === '[' ? ']' : od.open === '\\{' ? '\\}' : od.open === '|' ? '|' : od.open === '\\lVert' ? '\\rVert' : '\\rangle';
    const c = this.peek();
    if (c && this.isCloser(c) && KW[c.v].ch) { close = KW[c.v].ch!; this.i++; }
    else if (c && this.isKw(c, 'end')) this.i++;
    const L = od.open === '\\{' ? '\\left\\{' : '\\left' + od.open + (od.open.startsWith('\\') ? ' ' : '');
    const R = '\\right' + close + (close.startsWith('\\r') && close !== '\\right' ? '' : '');
    return { tex: L + ' ' + inner + ' ' + R, inner };
  }
  parseGroupContent(): string {
    this.i++;
    const inner = this.withStops([], () => this.parseExpr());
    const c = this.peek(); if (c && this.isCloser(c) && KW[c.v].endlike) this.i++;
    return inner;
  }
  parseSubArg(): string {
    const tk = this.peek(); if (!tk) return '';
    if (this.isKw(tk, 'begin')) return this.parseGroupContent();
    const d = this.kwOf(tk);
    if (d && d.open) return this.parseDelim().inner;
    let neg = '';
    if (this.isKw(tk, 'minus') || this.isKw(tk, 'neg')) { this.i++; neg = '-'; }
    const t = this.peek(); if (!t) return neg;
    if (t.k === 'var') {
      this.i++; let s = t.tex;
      if (!t.greek && 'ijklmnpq'.includes(t.v)) {
        for (;;) {
          const n = this.peek(), n2 = this.peek(1);
          if (n && n.k === 'var' && !n.greek && 'ijklmnpq'.includes(n.v) && !(n2 && n2.k === 'kw' && ['sub', 'of'].includes(n2.v))) { s += n.tex!; this.i++; } else break;
        }
      }
      return neg + s;
    }
    if (t.k === 'num') { this.i++; return neg + t.v; }
    const a = this.parsePrimary();
    return neg + (a ? a.tex : '');
  }
  parseExponent(base: Item, long?: boolean): string {
    const nt = this.peek();
    if (this.isKw(nt, 'begin')) return this.parseGroupContent();
    if (long && this.aheadEnd('endpower')) {
      const s = this.withStops([], () => this.parseSum()); this.consumeEnd(); return s;
    }
    if (long || (base.kind === 'var' && base.tex === 'e')) {
      const t = this.parseTerm({ implicitOnly: true });
      if (t) return t.tex;
    }
    const a = this.parseSignedPostfix({ noRaw: true });
    return a ? a.tex : '';
  }
  parsePrimary(): Item | null {
    const tk = this.peek(); if (!tk) return null;
    switch (tk.k) {
      case 'num': this.i++; return { tex: tk.v, kind: 'num' };
      case 'diff': this.i++; return { tex: '\\mathrm{d}' + tk.tex, kind: 'diff' };
      case 'word': this.i++; return { tex: '\\text{' + tk.src + '}', kind: 'text' };
      case 'textlit': this.i++; return { tex: '\\text{' + tk.src + '}', kind: 'text' };
      case 'var': {
        this.i++;
        const n = this.peek();
        if (tk.v === 'd' && n && ((n.k === 'var') || this.isKw(n, 'sq') || this.isKw(n, 'cu')))
          return { tex: '\\mathrm{d}', kind: 'dpre' };
        return { tex: tk.tex!, kind: 'var', callable: true };
      }
      case 'kw': return this.parseKw(tk);
    }
    return null;
  }
  parseKw(tk: Token): Item | null {
    const d = KW[tk.v];
    if (d.atomTex) { this.i++; return { tex: d.atomTex, kind: 'sym' }; }
    if (d.open) { const g = this.parseDelim(); return { tex: g.tex, kind: 'group' }; }
    if (d.sp === 'begin') { const c = this.parseGroupContent(); return { tex: '{' + c + '}', kind: 'group' }; }
    if (d.func) return this.parseFunc(d, tk);
    switch (d.sp) {
      case 'sqrt': return this.parseSqrt(d);
      case 'nroot': {
        this.i++; const idx = this.parsePrimary(); if (this.isKw(this.peek(), 'of')) this.i++;
        return { tex: '\\sqrt[' + (idx ? idx.tex : '') + ']{' + this.radicand() + '}', kind: 'rad' };
      }
      case 'frac': {
        this.i++;
        const num = this.withStops(['over'], () => this.parseSum());
        if (this.isKw(this.peek(), 'over')) this.i++;
        const den = this.withStops([], () => this.parseSum()); this.consumeEnd();
        return { tex: '\\frac{' + num + '}{' + den + '}', kind: 'frac' };
      }
      case 'int': return this.parseIntegral(d);
      case 'bigop': {
        this.i++; const b = this.parseBounds();
        const body = this.parseTerm();
        return { tex: d.tex + (b.lo ? '_{' + b.lo + '}' : '') + (b.hi ? '^{' + b.hi + '}' : '') + ' ' + (body ? body.tex : ''), kind: 'big' };
      }
      case 'lim': {
        this.i++; if (this.isKw(this.peek(), 'as')) this.i++;
        const lo = this.withStops(['of'], () => this.parseExpr());
        if (this.isKw(this.peek(), 'of')) this.i++;
        const body = this.parseSum();
        return { tex: '\\lim_{' + lo + '} ' + body, kind: 'big' };
      }
      case 'deriv': return this.parseDeriv(d);
      case 'partial': {
        this.i++; const n = this.peek();
        if (n && (n.k === 'var' || this.isKw(n, 'sq') || this.isKw(n, 'cu'))) return { tex: '\\partial', kind: 'dpre' };
        return { tex: '\\partial', kind: 'sym' };
      }
      case 'matrix': return this.parseMatrix(d, tk);
      case 'style': return this.parseStyle(d);
      case 'delim': {
        this.i++; if (this.isKw(this.peek(), 'begin')) { const c = this.parseGroupContent(); return { tex: d.l + c + d.r, kind: 'group' }; }
        const p = this.parseProduct({ implicitOnly: false });
        return { tex: d.l + p.tex + d.r, kind: 'group' };
      }
    }
    this.i++; return { tex: '\\text{' + tk.src + '}', kind: 'text' };
  }
  radicand(): string {
    if (this.isKw(this.peek(), 'begin')) return this.parseGroupContent();
    if (this.aheadEnd('endroot')) { const s = this.withStops([], () => this.parseSum()); this.consumeEnd(); return s; }
    const a = this.parsePostfix();
    if (!a) return '';
    return a.kind === 'group' && a.tex.startsWith('\\left(') ? a.tex.replace(/^\\left\(\s*/, '').replace(/\s*\\right\)$/, '') : a.tex;
  }
  parseSqrt(d: KwDef): Item {
    this.i++; if (this.isKw(this.peek(), 'of')) this.i++;
    const r = this.radicand();
    return { tex: d.idx ? '\\sqrt[' + d.idx + ']{' + r + '}' : '\\sqrt{' + r + '}', kind: 'rad' };
  }
  parseFunc(d: KwDef, tk: Token): Item {
    this.i++;
    const hadOf = !!(tk && / of$/.test(tk.src));
    let name = d.tex!;
    if (d.logbase) {
      const b = this.parseSubArg(); name = '\\log_{' + b + '}';
      if (this.isKw(this.peek(), 'of')) this.i++;
    } else {
      for (;;) {
        const t = this.peek();
        if (this.isKw(t, 'sq')) { name += '^{2}'; this.i++; }
        else if (this.isKw(t, 'cu')) { name += '^{3}'; this.i++; }
        else if (this.isKw(t, 'inv')) { name += '^{-1}'; this.i++; }
        else break;
      }
      if (hadOf || this.isKw(this.peek(), 'of')) {
        if (!hadOf) this.i++;
        if (this.kwOf(this.peek())?.open) { const g = this.parseDelim(); return { tex: name + (d.brace ? g.tex.replace(/^\\left\(/, '\\left\\{').replace(/\\right\)$/, '\\right\\}') : g.tex), kind: 'call' }; }
        const p = (d.brace || d.termArg) ? this.parseTerm() : this.parseProduct({ implicitOnly: false });
        const arg = p ? p.tex : '';
        const single = p && p.items && p.items.length === 1 && !/\s/.test(arg) && !d.brace && !/^\\frac/.test(arg);
        if (d.brace) return { tex: name + '\\left\\{' + arg + '\\right\\}', kind: 'call' };
        if (d.bare || single) return { tex: name + ' ' + arg, kind: 'call' };
        return { tex: name + '\\left(' + arg + '\\right)', kind: 'call' };
      }
    }
    if (this.startsAtom(this.peek()) && !this.isDiffBreak(this.peek(), this.peek(1))) {
      const a = this.parsePostfix();
      if (a) return { tex: name + ' ' + (d.brace ? '\\left\\{' + a.tex + '\\right\\}' : a.tex), kind: 'call' };
    }
    return { tex: name, kind: 'sym' };
  }
  parseStyle(d: KwDef): Item | null {
    this.i++;
    const t = this.peek();
    if (d.style === 'cap') {
      if (t && t.k === 'var') {
        this.i++;
        const tex = t.greek ? (GREEK_UP[t.v] || t.tex!) : t.tex!.toUpperCase();
        return { tex, kind: 'var', callable: true };
      }
      return this.parsePrimary();
    }
    const a = this.parsePrimary();
    if (!a) return { tex: '', kind: 'sym' };
    return { tex: d.style + '{' + a.tex + '}', kind: 'var', callable: true };
  }
  parseBounds(): { lo: string; hi: string } {
    let lo = '', hi = '';
    const t = this.peek();
    if (this.isKw(t, 'from')) {
      this.i++;
      lo = this.withStops(['to', 'of'], () => this.parseExpr());
      if (this.isKw(this.peek(), 'to')) { this.i++; hi = this.withStops(['of'], () => this.parseExpr()); }
    } else if (this.isKw(t, 'over') || this.isKw(t, 'in')) {
      this.i++; lo = this.withStops(['of'], () => this.parseSum());
    }
    if (this.isKw(this.peek(), 'of')) this.i++;
    return { lo, hi };
  }
  tryDiff(): string | null {
    const t = this.peek(); if (!t) return null;
    if (t.k === 'diff') { this.i++; return '\\mathrm{d}' + t.tex; }
    const n = this.peek(1);
    if (t.k === 'var' && t.v === 'd' && n && n.k === 'var') { this.i += 2; return '\\mathrm{d}' + n.tex; }
    return null;
  }
  parseIntegral(d: KwDef): Item {
    this.i++;
    const b = this.parseBounds();
    this.inInt++;
    let body, diffs = '';
    try {
      body = this.parseSum();
      for (let x; (x = this.tryDiff());) diffs += '\\,' + x;
    } finally { this.inInt--; }
    return { tex: d.tex + (b.lo ? '_{' + b.lo + '}' : '') + (b.hi ? '^{' + b.hi + '}' : '') + ' ' + body + diffs, kind: 'big' };
  }
  parseDeriv(d: KwDef): Item {
    this.i++; if (this.isKw(this.peek(), 'of')) this.i++;
    const num = this.withStops(['wrt'], () => this.parseSum());
    let v = '';
    if (this.isKw(this.peek(), 'wrt')) { this.i++; const a = this.parsePostfix(); v = a ? a.tex : ''; }
    const order = d.order || 1;
    const o = order > 1 ? '^{' + order + '}' : '';
    const vo = order > 1 ? '^{' + order + '}' : '';
    return { tex: '\\frac{' + d.cmd + o + ' ' + num + '}{' + d.cmd + ' ' + v + vo + '}', kind: 'frac' };
  }
  parseMatrix(d: KwDef, tk: Token): Item {
    this.i++;
    const dims = tk.dims;
    let hasSep = false;
    for (let j = this.i; j < this.t.length; j++) { const x = this.t[j]; if (x.k === 'kw' && (x.v === 'next' || x.v === 'row')) { hasSep = true; break; } if (x.k === 'kw' && KW[x.v].endlike) break; }
    const rows = []; let cur = [];
    if (dims && !hasSep) {
      for (let r = 0; r < dims[0]; r++) { const row = []; for (let c = 0; c < dims[1]; c++) { const a = this.parseSignedPostfix(); row.push(a ? a.tex : ''); } rows.push(row); }
      this.consumeEnd();
    } else {
      this.guard += 0;
      for (;;) {
        this.tick();
        const cell = this.withStops([], () => this.parseExpr());
        cur.push(cell);
        const t = this.peek();
        if (this.isKw(t, 'next')) { this.i++; continue; }
        if (this.isKw(t, 'row')) { this.i++; rows.push(cur); cur = []; continue; }
        if (t && KW[t.v] && KW[t.v].endlike) this.i++;
        else if (t && this.isCloser(t)) {}
        break;
      }
      if (cur.length > 1 || (cur.length === 1 && cur[0] !== '') || !rows.length) rows.push(cur);
    }
    const body = rows.map(r => {
      if (d.env === 'cases') {
        let s = r.join(' & ');
        s = s.replace(/\\text\{ (if|for|when) \}/, '& \\text{$1}\\; ').replace(/^(?!.*&)(.*?)\\text\{otherwise\}/, '$1& \\text{otherwise}');
        return s;
      }
      return r.join(' & ');
    }).join(' \\\\ ');
    return { tex: '\\begin{' + d.env + '} ' + body + ' \\end{' + d.env + '}', kind: 'matrix' };
  }
}

function convert(text: unknown, opts?: ConvertOpts): ConvertResult {
  opts = opts || {};
  try {
    const toks = tokenize(String(text || '').trim(), opts);
    const p = new Parser(toks);
    let out = '';
    while (p.i < toks.length) {
      out += (out ? ' ' : '') + p.parseExpr();
      if (p.i < toks.length) p.i++;
    }
    return { tex: out.replace(/\s+/g, ' ').trim(), ok: true };
  } catch (e) {
    return { tex: '\\text{' + String(text).replace(/[{}\\]/g, '') + '}', ok: false, error: (e as Error).message };
  }
}

// Speech buffer: words with a cursor. Inserts at the cursor; understands control phrases.
const NUMWORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const CTRL = /\b(end equation|finish equation|next equation|back ?space|scratch that|forward delete|(?:move|cursor|go) (?:the )?(?:cursor )?(?:left|right)(?: (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten))?(?: words?)?|(?:move|cursor|go|jump) to (?:the )?(?:start|beginning|front|end))\b/i;
// Show what was meant, not what the recognizer guessed (sign -> sin, fee -> phi).
const DISPLAY: Record<string, string> = Object.assign({}, GALIAS, { sign: 'sin', sinn: 'sin', cosign: 'cos', coz: 'cos', sinch: 'sinh', shine: 'sinh' });
delete DISPLAY.new; delete DISPLAY.ro; delete DISPLAY.ki; delete DISPLAY.zeta; delete DISPLAY.epsilon;
const fixWord = (w: string) => DISPLAY[w.toLowerCase()] || w;
function stripCommas(s: string) { for (let n = 0; n < 3; n++) s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1'); return s; }
// state = { words: string[], cur: number }; returns { words, cur, commits: string[] }
function feed(state: { words: string[]; cur: number }, chunk: string): { words: string[]; cur: number; commits: string[] } {
  let words = state.words.slice(), cur = Math.min(state.cur, words.length);
  const commits: string[] = [];
  const parts = stripCommas(String(chunk)).split(CTRL);
  parts.forEach((p, i) => {
    if (i % 2 === 0) {
      const t = p.replace(/^[\s.,;!?]+|[\s.,;!?]+$/g, '');
      if (t) { const w = t.split(/\s+/).map(fixWord); words.splice(cur, 0, ...w); cur += w.length; }
      return;
    }
    const c = p.toLowerCase();
    if (/^back ?space$/.test(c)) { if (cur > 0) { words.splice(cur - 1, 1); cur--; } }
    else if (c === 'scratch that') { words = []; cur = 0; }
    else if (c === 'forward delete') { if (cur < words.length) words.splice(cur, 1); }
    else if (/(end|finish|next) equation/.test(c)) { if (words.length) commits.push(words.join(' ')); words = []; cur = 0; }
    else if (/to (the )?(start|beginning|front)/.test(c)) cur = 0;
    else if (/to (the )?end/.test(c)) cur = words.length;
    else {
      const m = c.match(/(left|right)(?: (\d+|\w+))?/)!;
      const n = m[2] ? (isNaN(+m[2]) ? (NUMWORDS[m[2]] || 1) : +m[2]) : 1;
      cur = m[1] === 'left' ? Math.max(0, cur - n) : Math.min(words.length, cur + n);
    }
  });
  return { words, cur, commits };
}

export { convert, tokenize, feed, KW, PH };
