/* Counts the primes up to each number, then writes an Ersa script that shows them.
   Run it with: node primes.mjs > primes.scene */
const isPrime = n => {
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false;
  return n > 1;
};

let count = 0;
const rows = [];
for (let n = 1; n <= 1000; n++) {
  if (isPrime(n)) count++;
  if (n % 20 === 0) rows.push(`  ${n}, ${count}`);
}

console.log(`data d
  number, primes
${rows.join('\n')}
end
text q "There are {d.primes.max} primes up to 1000" at top
graph g from d number primes
show q
draw g for 3
wait 1`);
