// What the commands reference and the "What can I say?" guide list.

export interface Command { say: string; does: string; }

export const COMMANDS: Command[] = [
  { say: 'end equation', does: 'add to sheet' },
  { say: 'backspace', does: 'delete last word' },
  { say: 'forward delete', does: 'delete next word' },
  { say: 'scratch that', does: 'clear equation' },
  { say: 'move left 3', does: 'move cursor' },
  { say: 'cursor to start', does: 'jump cursor (or end)' },
  { say: 'erase board', does: 'clear sheet' },
  { say: 'hide commands', does: 'close this' },
];

export const STRUCTURE: Command[] = [
  { say: 'begin … end', does: 'group' },
  { say: 'end root', does: 'close a root' },
  { say: 'end power', does: 'close an exponent' },
  { say: 'next · row', does: 'matrix cells' },
  { say: 'end matrix', does: 'leave matrix' },
];

/** The commands reference: a cheat sheet of things to say, grouped like a printed reference card.
 *  Each line is one or more phrases separated by ", ". A note is only for what the phrase alone doesn't show. */
export interface RefLine { say: string; note?: string; }
export const REFERENCE: { name: string; lines: RefLine[] }[] = [
  { name: 'Structure', lines: [
    { say: 'begin a plus b end over c' },
    { say: 'square root of x plus 1 end root' },
    { say: 'x to the power of n plus 1 end power' },
    { say: 'matrix a next b row c next d end matrix' },
    { say: 'cases x if x greater than 0 row negative x otherwise end cases' },
    { say: 'text because end text' },
    { say: 'capital t sub 0', note: 'capital for uppercase' },
  ] },
  { name: 'Algebra', lines: [
    { say: 'x squared plus 2 x' },
    { say: '2 x over 3' },
    { say: 'e to the minus t over tau' },
    { say: 'x sub i j, n choose k' },
    { say: 'x plus or minus y, a not equal to b' },
    { say: 'log base 2 of x, absolute value of x' },
  ] },
  { name: 'Calculus', lines: [
    { say: 'integral from 0 to 1 of x squared dx' },
    { say: 'double integral over capital d of f dA' },
    { say: 'sum from n equals 1 to infinity of 1 over n squared' },
    { say: 'limit as x approaches 0 of sine x over x' },
    { say: 'd squared y over d x squared, partial f over partial x' },
    { say: 'y double prime, x dot' },
  ] },
  { name: 'Linear algebra', lines: [
    { say: '3 by 3 matrix 1 0 0 0 1 0 0 0 1' },
    { say: 'determinant of capital a, capital a transpose, capital a inverse' },
    { say: 'bold x, x hat, u cross v, norm of v' },
  ] },
  { name: 'Engineering', lines: [
    { say: 'laplace transform of f of t' },
    { say: 'e to the j omega t' },
    { say: 'v sub out equals 5 volts' },
    { say: 'magnitude of z, real part of z' },
  ] },
  { name: 'Physics', lines: [
    { say: 'rocket equation, ideal gas law, vis viva equation', note: 'the whole equation' },
    { say: 'specific impulse, mach number, reynolds number' },
    { say: 'temperature equals 300 kelvin, 7.8 kilometers per second' },
    { say: 'm dot, delta v, c sub p, angle of attack' },
  ] },
];

export const PHRASE_TOPICS: { name: string; phrases: string[] }[] = [
  { name: 'Algebra', phrases: [
    'x squared plus 2 x', '2 x over 3', 'begin a plus b end over c', 'square root of x plus 1 end root',
    'e to the minus t over tau', 'x sub i j', 'n choose k', 'absolute value of x minus 1', 'x to the power of n plus 1 end power',
    'log base 2 of x', 'x plus or minus y', 'a not equal to b',
  ] },
  { name: 'Calculus', phrases: [
    'integral from 0 to 1 of x squared dx', 'double integral over capital d of f dA', 'sum from n equals 1 to infinity of 1 over n squared',
    'limit as x approaches 0 of sine x over x', 'dy over dx', 'd squared y over d x squared', 'partial f over partial x',
    'derivative of x squared with respect to x', 'y double prime', 'x dot',
  ] },
  { name: 'Linear algebra', phrases: [
    'matrix a next b row c next d end matrix', '2 by 2 matrix 1 0 0 1', 'determinant of capital a', 'capital a transpose',
    'capital a inverse', 'bold x', 'x hat', 'a dot b', 'u cross v', 'norm of v',
  ] },
  { name: 'Physics', phrases: [
    'rocket equation', 'ideal gas law', 'vis viva equation', 'lift equation', 'specific impulse', 'mach number',
    'temperature equals 300 kelvin', '7.8 kilometers per second', 'm dot', 'delta v', 'c sub p', 'angle of attack',
  ] },
  { name: 'Engineering', phrases: [
    'laplace transform of f of t', 'e to the j omega t', 'v sub out equals 5 volts', 'magnitude of z', 'real part of z',
    'cases x if x greater than 0 row negative x otherwise end cases', 'text because end text',
  ] },
];
