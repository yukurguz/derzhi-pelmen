// Запуск из корня репозитория: node one-tap.cjs
// Используется та же модель движения, что и в браузере.
const {readFileSync} = require("node:fs")
const {runInNewContext} = require("node:vm")
const [model, ui] = readFileSync(__dirname + "/game.js", "utf8").split("const byId")
if (!ui) throw Error("Проверьте границу между физикой и интерфейсом")
const {fresh, step, dt} = runInNewContext(model + "\n;({fresh,step,dt})", {Math})
for (const side of [1, -1]) {
  let start = fresh(side), tests = 0, wins = 0
  do {
    for (const dir of [-1, 1]) {
      const held = {...start}
      while (step(held, dir) === "run") {
        const coast = {...held}
        let result
        do { result = step(coast, 0) } while (result === "run")
        tests++
        if (result === "won") wins++
        if (dir === -side && start.tick === 50 && [75,76,77].includes(held.tick))
          console.log({side,dir,press:start.tick,release:held.tick,result,seconds:coast.tick*dt})
      }
    }
  } while (step(start, 0) === "run")
  console.log({side, idleSeconds:start.tick*dt, tests, wins})
}
