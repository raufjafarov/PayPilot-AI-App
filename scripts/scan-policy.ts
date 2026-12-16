const literalDemoLogin =
  /(?:demo|test)[^\s@]*@(?!example\.invalid\b)[\w.-]+\.[a-z]{2,}|(?:password|passcode)\s*[:=]\s*[^\s]*\d{4,}/i;

export function invalidFixture(path: string, data: string) {
  if (path === ".env.example") {
    return data.split(/\r?\n/).some((line) => line && !/^[A-Z_]+=$/.test(line));
  }
  return /\.sql$/i.test(path) && literalDemoLogin.test(data);
}
