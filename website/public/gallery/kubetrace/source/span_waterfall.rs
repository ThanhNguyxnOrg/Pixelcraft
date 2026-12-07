use std::env;
use ratatui::{
    layout::{Constraint, Direction, Layout},
    style::{Color, Modifier, Style},
    text::Line,
    widgets::{Block, Borders, Cell, Paragraph, Row, Table},
    Frame,
};

/// KubeTrace Multiplexer — Rust Ratatui Span Waterfall
/// Honors NO_COLOR, adapts cleanly to 80x24 terminals, and keeps
/// every span duration right-aligned with explicit ASCII bar fallbacks.
pub struct SpanEntry {
    pub service: &'static str,
    pub operation: &'static str,
    pub duration_ms: u32,
    pub status: &'static str,
}

pub fn no_color_enabled() -> bool {
    env::var_os("NO_COLOR").is_some()
}

pub fn render_waterfall(frame: &mut Frame, spans: &[SpanEntry], selected: usize) {
    let mono = no_color_enabled();
    let chunks = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Length(3), Constraint::Min(8), Constraint::Length(2)])
        .split(frame.area());

    let header_style = if mono {
        Style::default().add_modifier(Modifier::BOLD)
    } else {
        Style::default().fg(Color::Cyan).add_modifier(Modifier::BOLD)
    };

    let header = Paragraph::new(Line::from("KUBETRACE · trace=9f4a21c · p99=142ms · NO_COLOR safe"))
        .style(header_style)
        .block(Block::default().borders(Borders::BOTTOM));
    frame.render_widget(header, chunks[0]);

    let rows: Vec<Row> = spans
        .iter()
        .enumerate()
        .map(|(idx, span)| {
            let marker = if idx == selected { ">" } else { " " };
            let bar_len = ((span.duration_ms as usize) / 12).clamp(1, 16);
            let bar = "#".repeat(bar_len);
            let row_style = if idx == selected {
                Style::default().add_modifier(Modifier::REVERSED)
            } else {
                Style::default()
            };
            Row::new(vec![
                Cell::from(format!("{marker} {}", span.service)),
                Cell::from(span.operation),
                Cell::from(bar),
                Cell::from(format!("{:>4} ms", span.duration_ms)),
                Cell::from(span.status),
            ])
            .style(row_style)
        })
        .collect();

    let table = Table::new(
        rows,
        [
            Constraint::Length(18),
            Constraint::Min(18),
            Constraint::Length(18),
            Constraint::Length(8),
            Constraint::Length(6),
        ],
    )
    .header(Row::new(["Service", "Operation", "Timeline", "Dur", "Code"]).style(header_style))
    .block(Block::default().title("Span Waterfall").borders(Borders::NONE));

    frame.render_widget(table, chunks[1]);

    let footer = Paragraph::new("j/k move · Enter inspect · / filter · q quit");
    frame.render_widget(footer, chunks[2]);
}
