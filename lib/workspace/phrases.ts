// What the "What can I say?" guide and the commands panel list.

export interface Command { say: string; does: string; }

export const COMMANDS: Command[] = [
  { say: 'end equation', does: 'add to sheet' },
  { say: 'backspace', does: 'delete last word' },
  { say: 'forward delete', does: 'delete next word' },
  { say: 'scratch that', does: 'clear equation' },
  { say: 'move left 3', does: 'move cursor' },
  { say: 'cursor to end', does: 'jump cursor (or start)' },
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

export const PHRASE_TOPICS: { name: string; phrases: string[] }[] = [
  { name: 'Algebra', phrases: [
    'x squared plus 2 x', '2 x over 3', 'begin a plus b end over c', 'square root of x plus 1 end root',
    'e to the minus t over tau', 'x sub i j', 'n choose k', 'absolute value of x minus 1', 'x to the power of n plus 1 end power',
    'log base 2 of x', 'x plus or minus y', 'a not equal to b',
  ] },
  { name: 'Calculus', phrases: [
    'integral from 0 to 1 of x squared dx', 'double integral over D of f dA', 'sum from n equals 1 to infinity of 1 over n squared',
    'limit as x approaches 0 of sine x over x', 'dy over dx', 'd squared y over d x squared', 'partial f over partial x',
    'derivative of x squared with respect to x', 'y double prime', 'x dot',
  ] },
  { name: 'Linear algebra', phrases: [
    'matrix a next b row c next d end matrix', '2 by 2 matrix 1 0 0 1', 'determinant of A', 'capital a transpose',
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
