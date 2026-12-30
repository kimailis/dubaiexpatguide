/** Original Dubai waterfront vignette. All colours follow the page theme. */
export default function Skyline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 660 190" className="skyline" fill="currentColor">
      <circle cx="468" cy="106" r="58" fill="var(--sun)" />
      <g className="night-sky">
        <circle cx="488" cy="84" r="54" fill="var(--paper)" />
        <path d="M417 29l2 6 5 2-5 2-2 6-2-6-5-2 5-2zM569 39l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM214 29l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="var(--sun)" />
        <circle cx="269" cy="52" r="1.7" /><circle cx="380" cy="64" r="1.3" /><circle cx="480" cy="20" r="1.5" />
        <circle cx="599" cy="73" r="1.5" /><circle cx="147" cy="33" r="1.5" />
      </g>
      <g opacity=".16">
        <path d="M28 160v-9h21v-7h33v-21h17v22h17v-11h9v-7h18v19h31v-17h28v-25h15v27h14V93h18v16h20v19h13v-24h20v22h11v-8h21v13h44v-24h9V89h14v36h29v-8h22v-11h18v33h19V97h19v32h15v-9h14v-14h20v31h27v-11h25v23h19v11z" />
        <path d="M209 146V88h6v-7h8v65m67-12V73h6v-9h3v9h5v61m174 0V82l9 7v45"/>
      </g>
      <g opacity=".45">
        <path d="M103 160v-6h57v-8h9v-19h16v18h19v-14h19v16h13V99l15-15v59h11V78h9v-5h3v5h8v59h9v-25h13v32h31v-11h18V96h10v-9h7v52h23v-13h21v22h17v-40h11v-9h3v9h9v38h11v-18h17v11h26v-19h21v25h22v-11h29v15h20v4h29v7z"/>
        <path fillRule="evenodd" d="M546 148v-63h42v63h-6V91h-30v57z" />
      </g>
      <path d="M331 161v-18h3v-25h4v-18h3V78h3V58h3V39h2V12h1v36h2v22h3v20h3v19h3v20h3v17h4v15z"/>
      <path d="M65 161q20-3 37-3h29q28-8 54-5h50v-7h22v7h22v-16h8v-7h16v23h8v-13h17v12h51v-41l12-8v48h9v-31l14-6v36h27v-6h27v8h27q43-41 85 0h31l36 9z"/>
      <path fill="var(--paper)" d="M516 152q22-24 48 0z"/>
      <path d="M163 154q-29-34 10-79l-2 80zm13-68q28 40 8 69h-10z" opacity=".68"/>
      <path d="M172 154l3-88m-8 10q-42 47-4 78m6-58h16" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M74 169q12 4 40 0l-7 6H80zm14-2 12-27v25zm14-18 10 17-10-2z"/>
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M21 161h633M103 175h42m23-7h26m9 0h123m25 1h137m-88 6h53m63-5h99m-67 5h21M308 177h56m-37 6h28m-95-11h16" opacity=".55"/>
        <path d="M87 89q5-3 10 1 3-7 10-6m-2-12q7-1 10 4 7-6 14-4m-66 30q5-1 8 2 4-4 8-4" strokeWidth="1.6"/>
      </g>
    </svg>
  );
}
