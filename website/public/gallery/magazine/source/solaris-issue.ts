import { LitElement, css, html } from "lit";
import { customElement, property } from "lit/decorators.js";

/**
 * SOLARIS Issue 09 — Lit Web Component (Shadow DOM)
 * Editorial cinema & acoustics essay plate with constrained 62ch measure,
 * logical spacing properties, and explicit focus-visible styling.
 */
@customElement("solaris-issue-plate")
export class SolarisIssuePlate extends LitElement {
  @property({ type: String }) issueNumber = "09";
  @property({ type: String }) essayTitle = "Architecture of the Soundstage";
  @property({ type: String }) author = "Maren Lindqvist";

  static styles = css`
    :host {
      display: block;
      max-inline-size: 62ch;
      padding-block: 2rem;
      padding-inline: 1.5rem;
      color: var(--solaris-ink, currentColor);
    }
    h1 {
      font-size: clamp(2rem, 5vw, 3.5rem);
      line-height: 0.96;
      letter-spacing: -0.03em;
      margin-block: 0.75rem 1rem;
    }
    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 3px;
    }
  `;

  render() {
    return html`
      <article aria-labelledby="essay-heading">
        <p>SOLARIS · ISSUE ${this.issueNumber} · CINEMA &amp; ACOUSTICS</p>
        <h1 id="essay-heading">${this.essayTitle}</h1>
        <p>By ${this.author} · 12 min read</p>
        <a href="#full-essay">Read full essay</a>
      </article>
    `;
  }
}
