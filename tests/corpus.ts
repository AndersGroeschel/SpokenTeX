// Spoken inputs used by the regression snapshot. Add new phrases freely; the
// snapshot records what the parser produces today so refactors can't change it silently.
export const CORPUS: string[] = [
  // algebra
  'x squared plus 2 x', 'a over b', '2 x over 3', 'square root of x', 'square root of x plus 1 end root',
  'e to the minus t over tau', 'begin a plus b end over c', 'open paren a plus b close paren squared',
  'x sub i j', 'n choose k', 'x equals negative b plus or minus square root of b squared minus 4 a c end root over 2 a',
  'x to the power of n plus 1 end power', 'x to the third', 'a times b divided by c', '3 point 1 4', 'twenty one plus 1,000',
  'f of x equals x cubed minus 1', 'f of x comma y', 'g of open paren x plus 1 close paren', 'x is less than or equal to 5',
  'a not equal to b', 'x approximately 3', 'absolute value of x', 'open absolute value x minus 1 close absolute value',
  'floor of x', 'ceiling of x over 2', 'log base 2 of x', 'natural log of x squared', 'sine squared x plus cosine squared x equals 1',
  'arc tangent of y over x', 'cube root of 27', 'root 5 of x', 'fraction a plus b over c end fraction', 'one half m v squared',
  'x factorial', '50 percent', 'x prime', 'y double prime', 'x dot', 'x hat', 'x bar', 'a dot b', 'capital a', 'capital gamma',
  'bold x', 'vec v', 'unit vector i', 'blackboard r', 'script L', 'text because end text', 'x such that x in reals',
  'alpha plus beta equals gamma', 'α + β = γ', 'x² + y² = r²', 'fee plus sigh', 'x comma y semicolon z', 'a colon b',
  'for all x there exists y', 'A implies B', 'p if and only if q', 'f maps to g', 'A union B intersection C',
  // calculus
  'integral from 0 to 1 of x squared dx', 'double integral over D of f dA', 'integral of e to the x dx',
  'sum from n equals 1 to infinity of 1 over n squared', 'limit as x approaches 0 of sine x over x',
  'd squared y over d x squared', 'partial f over partial x', 'derivative of x squared with respect to x',
  'second partial derivative of u with respect to t', 'dy over dx', 'integral from a to b of f of x dx',
  'contour integral of E dot d l', 'big product from i equals 1 to n of x sub i', 'limit as x approaches 0 from the right of 1 over x',
  'gradient of f', 'divergence of F', 'curl of F', 'laplacian of u', 'del cross F', 'nabla squared phi',
  'integral from 0 to 2 pi of sine theta d theta', 'triple integral over V of rho dV',
  // linear algebra
  'matrix a next b row c next d end matrix', '3 by 3 matrix 1 0 0 0 1 0 0 0 1', 'determinant of A', 'A transpose', 'A inverse',
  'paren matrix 1 next 2 end matrix times x', 'determinant matrix a next b row c next d end matrix', 'trace of A B', 'rank of A',
  'A dagger', 'z conjugate', 'identity matrix', 'zero vector', 'span of v sub 1 comma v sub 2',
  // engineering
  'laplace transform of f of t', 'e to the j omega t', 'v sub out equals 5 volts', 'magnitude of z', 'real part of z',
  'cases x if x greater than 0 row negative x otherwise end cases', 'R equals 10 kilohms', '60 hertz', 'x mod 3',
  'fourier transform of open paren x of t close paren', 'inverse laplace of F of s',
  // physics
  'rocket equation', 'vis viva equation', 'ideal gas law', 'lift equation', 'navier stokes',
  'gravitational parameter', 'specific impulse', 'mach number', 'reynolds number', 'specific heat ratio', 'semi major axis',
  'temperature equals 300 kelvin', '101 kilopascals', '7.8 kilometers per second', 'm dot', 'delta v', 'c sub p', 'angle of attack',
  'begin gamma minus 1 end over 2', 'capital t sub 0', 'pressure of t', 'velocity equals 9.81 meters per second squared times time',
  '90 degrees', '25 degrees celsius', 'speed of light', 'h bar', 'x sub free stream',
  // odd inputs / robustness
  '', 'end', 'over', 'plus', 'times', 'open paren', 'close paren', 'integral', 'matrix', 'the the the', 'hello world',
  'x over over y', 'square root of', 'sum', 'limit', 'derivative', 'begin begin x', 'x to the', 'sub', '1 by 2',
  'x|y', 'x / y', 'a * b', '{x}', '[x]', "f'", 'x ^ 2', 'x = 3.', 'Is x greater than 3?',
];
