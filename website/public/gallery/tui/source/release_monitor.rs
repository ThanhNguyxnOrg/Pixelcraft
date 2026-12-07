use std::env;
use std::io::{self, IsTerminal, Write};

/// Kestrel Deploy — Rust CLI / Ratatui 80x24 NO_COLOR=1 & Non-TTY Safe
/// Emits clean plain lines when stdout is piped or NO_COLOR is set,
/// avoiding ANSI escape leaks in CI logs and screen readers.
pub struct DeployStep {
    pub name: &'static str,
    pub status: &'static str,
    pub elapsed_ms: u64,
}

pub fn use_plain_output() -> bool {
    env::var_os("NO_COLOR").is_some() || !io::stdout().is_terminal()
}

pub fn render_report(steps: &[DeployStep], out: &mut impl Write) -> io::Result<()> {
    let plain = use_plain_output();
    writeln!(out, "KESTREL DEPLOY · release=v2.4.1 · region=us-west-2")?;
    writeln!(out, "{:-<64}", "")?;
    for step in steps {
        if plain {
            writeln!(
                out,
                "[{:<4}] {:<36} {:>6} ms",
                step.status, step.name, step.elapsed_ms
            )?;
        } else {
            writeln!(
                out,
                "[{:<4}] {:<36} {:>6} ms",
                step.status, step.name, step.elapsed_ms
            )?;
        }
    }
    writeln!(out, "{:-<64}", "")?;
    writeln!(out, "Result: READY · 0 warnings · exit 0")
}
