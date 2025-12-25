// This is the part that would be on the ESP32
const depthLookupTable = [];
const totalVolume = 150;
const sensorJitter = 5;

function lookup(measuredDepth) {
  let smaller = 0;
  for (let i = 0; i < depthLookupTable.length; i++) {
    if (depthLookupTable[i] >= measuredDepth) {
      if (i === 0) {
        return 0;
      }
      const p1 = depthLookupTable[i - 1];
      const p2 = depthLookupTable[i];
      const ratio = (measuredDepth - p1) / (p2 - p1);
      return (p1 + ratio) * (totalVolume / (depthLookupTable.length - 1));
    }
  }
}

function calibrate() {
  const initial = readCleanedSensor();
  console.log("Initial depth:", initial);
  let iterations = 0;
  while (readCleanedSensor() - initial < sensorJitter && iterations < 2048) {
    iterations++;
    // wait until water level changes
    sleep(1000);
  }
  if (iterations >= 2048) {
    console.log(
      "Calibration failed: water level did not change",
      readCleanedSensor(),
      initial
    );
    return;
  }
  console.log("Water level changed, starting measurement");
  runMeasurement();
  console.log("Calibration done.");
}

function runMeasurement() {
  let sameValueCount = 0;
  for (let i = 0; i < 2048; i++) {
    const depth = readCleanedSensor();
    depthLookupTable.push(depth);
    if (
      depthLookupTable.length > 30 &&
      Math.abs(depth - depthLookupTable[depthLookupTable.length - 30]) < 1
    ) {
      sameValueCount++;
      if (sameValueCount >= 10) {
        console.log(
          "Measurement stabilized, ending early at",
          depthLookupTable.length,
          "entries."
        );
        break;
      }
    } else {
      sameValueCount = 0;
    }
    sleep(1000);
  }
}

function readCleanedSensor() {
  let total = 0;
  const iterCount = 10;
  for (let i = 0; i < iterCount; i++) {
    total += readSensor();
  }
  return total / iterCount;
}

// We assume these functions exist:
// readSensor() - reads the depth sensor and returns a depth value
// sleep(ms) - sleeps for ms milliseconds
