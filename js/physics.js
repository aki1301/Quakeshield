/**
 * QuakeShield illustrative structural dynamics.
 *
 * Single-degree-of-freedom damped oscillator:
 *   m x'' + c x' + k x = -m a_g(t)
 *
 * Integrated with the semi-implicit Euler method at a fixed time step.
 * Outputs are simulated model values, not laboratory or field measurements.
 */
(function (root) {
  const DT = 0.002;
  const SAMPLE_DT = 0.05;
  const MASS = 1.8e6;

  const SPECS = {
    conv: {
      id: "conv",
      name: "Conventional building",
      foundation: "Fixed standard foundation",
      configuration: "Fixed-base frame, idealized as one lateral degree of freedom",
      fn: 2.4,
      zeta: 0.05
    },
    iso: {
      id: "iso",
      name: "Base-isolated building",
      foundation: "Elastomeric base-isolation layer",
      configuration: "Flexible isolators with a rigid-superstructure idealization",
      fn: 0.45,
      zeta: 0.18
    }
  };

  function derive(spec, mass) {
    const m = mass || MASS;
    const omega = 2 * Math.PI * spec.fn;
    const k = m * omega * omega;
    const c = 2 * spec.zeta * Math.sqrt(k * m);
    return {
      fn: spec.fn,
      zeta: spec.zeta,
      mass: m,
      omega: omega,
      k: k,
      c: c,
      period: 1 / spec.fn,
      foundation: spec.foundation,
      configuration: spec.configuration,
      name: spec.name
    };
  }

  function createOscillator(spec) {
    const derived = derive(spec, MASS);
    return {
      fn: derived.fn,
      zeta: derived.zeta,
      mass: derived.mass,
      omega: derived.omega,
      k: derived.k,
      c: derived.c,
      period: derived.period,
      foundation: derived.foundation,
      configuration: derived.configuration,
      name: derived.name,
      x: 0,
      v: 0,
      aRel: 0,
      aAbs: 0,
      maxDisp: 0,
      peakAcc: 0,
      unstable: false
    };
  }

  function rawSignal(t, intensity, duration) {
    const f1 = 2.35 - (intensity - 5) * 0.035;
    const attack = 1 - Math.exp(-t / 0.85);
    const decay = Math.exp(-t / (duration * 0.52));
    const envelope = attack * decay;
    const signal =
      0.72 * Math.sin(2 * Math.PI * f1 * t) +
      0.18 * Math.sin(2 * Math.PI * f1 * 2.05 * t + 0.65) +
      0.1 * Math.sin(2 * Math.PI * 0.7 * t + 1.15);
    return envelope * signal;
  }

  function calibrationScale(intensity, duration, pga) {
    let peak = 0;
    const steps = Math.max(200, Math.ceil(duration / 0.01));
    for (let i = 0; i <= steps; i += 1) {
      const t = (i / steps) * duration;
      peak = Math.max(peak, Math.abs(rawSignal(t, intensity, duration)));
    }
    if (peak < 1e-8) return 0;
    return pga / peak;
  }

  function groundAccel(session, t) {
    if (t < 0 || t > session.duration) return 0;
    return session.scale * rawSignal(t, session.intensity, session.duration);
  }

  function createSeries() {
    return {
      t: [],
      ag: [],
      xC: [],
      vC: [],
      aC: [],
      xI: [],
      vI: [],
      aI: []
    };
  }

  function round6(value) {
    return Math.round(value * 1e6) / 1e6;
  }

  function pushSample(session) {
    const series = session.series;
    series.t.push(round6(session.t));
    series.ag.push(round6(session.ag));
    series.xC.push(round6(session.conv.x));
    series.vC.push(round6(session.conv.v));
    series.aC.push(round6(session.conv.aAbs));
    series.xI.push(round6(session.iso.x));
    series.vI.push(round6(session.iso.v));
    series.aI.push(round6(session.iso.aAbs));
  }

  function stepOscillator(model, ag, dt) {
    const aRel = (-model.c * model.v - model.k * model.x) / model.mass - ag;
    if (!isFinite(aRel)) {
      model.unstable = true;
      return;
    }
    model.v += aRel * dt;
    model.x += model.v * dt;
    model.aRel = aRel;
    model.aAbs = aRel + ag;
    const absX = Math.abs(model.x);
    const absA = Math.abs(model.aAbs);
    if (absX > model.maxDisp) model.maxDisp = absX;
    if (absA > model.peakAcc) model.peakAcc = absA;
    if (!isFinite(model.x) || !isFinite(model.v) || absX > 30) {
      model.unstable = true;
    }
  }

  function createSession(params) {
    const session = {
      t: 0,
      duration: params.duration,
      intensity: params.intensity,
      pga: params.pga,
      scale: calibrationScale(params.intensity, params.duration, params.pga),
      conv: createOscillator(SPECS.conv),
      iso: createOscillator(SPECS.iso),
      series: createSeries(),
      sampleAcc: 0,
      groundX: 0,
      groundV: 0,
      ag: 0,
      saved: false,
      unstable: false
    };
    session.ag = groundAccel(session, 0);
    pushSample(session);
    return session;
  }

  function advance(session, simDt) {
    if (!isFinite(simDt) || simDt <= 0) {
      return session.t >= session.duration - 1e-6;
    }
    let remaining = simDt;
    while (remaining > 1e-9 && session.t < session.duration - 1e-9) {
      const room = session.duration - session.t;
      const dt = Math.min(DT, remaining, room);
      if (dt <= 1e-12) break;
      const ag = groundAccel(session, session.t);
      stepOscillator(session.conv, ag, dt);
      stepOscillator(session.iso, ag, dt);
      session.ag = ag;
      if (session.conv.unstable || session.iso.unstable) {
        session.unstable = true;
        return true;
      }
      session.t = Math.min(session.duration, session.t + dt);
      session.groundV += ag * dt;
      session.groundV *= Math.exp(-dt * 1.4);
      session.groundX += session.groundV * dt;
      session.groundX *= Math.exp(-dt * 0.55);
      session.sampleAcc += dt;
      if (session.sampleAcc >= SAMPLE_DT - 1e-9) {
        pushSample(session);
        session.sampleAcc = 0;
      }
      remaining -= dt;
    }
    return session.t >= session.duration - 1e-6;
  }

  function finalize(session) {
    const series = session.series;
    const lastT = series.t.length ? series.t[series.t.length - 1] : -1;
    if (session.t - lastT > 0.001) pushSample(session);
  }

  function runToEnd(params) {
    const session = createSession(params);
    advance(session, params.duration + DT);
    finalize(session);
    return session;
  }

  root.QuakePhysics = {
    DT: DT,
    SAMPLE_DT: SAMPLE_DT,
    MASS: MASS,
    SPECS: SPECS,
    derive: derive,
    createSession: createSession,
    advance: advance,
    finalize: finalize,
    runToEnd: runToEnd
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
