export function generate6Digit() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
