// Static HTML provides the still and accessible text on the homepage.
// All three pages share one set of viewer controls, with no fetch or build.
(() => {
  const host = document.querySelector('[data-study-host]');
  if (host) {
    host.innerHTML = `
      <figure id="study" class="viewer" aria-label="Proposed EEG link and exterior covers">
        <div class="scene"></div>
        <figcaption id="omissions"><span class="hint">Drag or use arrow keys to rotate · + / − to zoom · Home to reset<br></span><span class="description">Proposed EEG → hardware signal · Concept covers · Integration unverified</span></figcaption>
      </figure>`;
  }
  const viewer = document.getElementById('study');
  viewer.querySelector('.scene').insertAdjacentHTML('beforeend', `
    <canvas role="img" aria-label="Early arm support study" aria-describedby="help omissions"></canvas>
    <button class="callout headband" data-point="15.6,55,4" data-focus="eeg" aria-label="Inspect separate EEG harness">EEG harness</button>
    <button class="callout housing" data-focus="housing" data-point="-18,51,-18" aria-label="Inspect rear housing"><span><span class="long">Rear </span>housing</span></button>
    <button class="callout upper" data-focus="upper" data-point="4,32,2" aria-label="Inspect upper-arm brace">Upper arm</button>
    <button class="callout cuff" data-focus="cuff" data-point="14,9,16" aria-label="Inspect forearm rail">Forearm rail</button>
    <button class="return" aria-label="Return to assembly view">← Assembly</button>`);
  viewer.querySelector('figcaption').insertAdjacentHTML('beforebegin', `
    <div class="tools">
      <button type="button" class="separate" aria-haspopup="dialog" aria-controls="exploded" title="Exploded view" hidden>
        <svg aria-hidden="true"><use href="#layers"/></svg>
        <span>Exploded view</span>
      </button>
      <label title="Show proposed EEG signal path"><input type="checkbox" id="eeg" checked aria-label="EEG link concept"><span aria-hidden="true"></span>EEG<b class="link-word">link</b></label>
      <button id="covers" type="button" aria-pressed="true" aria-label="Shells and trim concept" title="Show or hide proposed covers and trim">
        <span aria-hidden="true"></span>Shells
      </button>
      <div class="control-set">
        <button class="icon" data-key="ArrowLeft" aria-label="Rotate left" title="Rotate left"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6-6 6 6 6M4 12h12a5 5 0 0 1 5 5"/></svg></button>
        <button class="icon" data-key="ArrowRight" aria-label="Rotate right" title="Rotate right"><svg class="flip" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6-6 6 6 6M4 12h12a5 5 0 0 1 5 5"/></svg></button>
        <button class="icon extra" data-key="-" aria-label="Zoom out" title="Zoom out">−</button>
        <button class="icon extra" data-key="+" aria-label="Zoom in" title="Zoom in">+</button>
        <button class="icon" id="reset" aria-label="Reset view" title="Reset view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button>
        <button class="icon" id="expand" aria-label="Expand model"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button>
      </div>
    </div>`);
  viewer.insertAdjacentHTML('beforeend', `
    <span id="help" class="sr">Drag or use arrow keys to turn. Plus and minus zoom. Home resets the view. EEG link shows a proposed signal direction. Shells adds concept covers. Switch both off to see the original assembly.</span>
    <span role="status" class="sr"></span>`);
  document.body.insertAdjacentHTML('beforeend', `
    <dialog aria-label="Expanded 3D model"></dialog>
    <dialog id="exploded" aria-labelledby="split-heading" aria-describedby="split-note">
      <div class="split-header">
        <h2 id="split-heading">Exploded view</h2>
        <button class="icon" type="button" autofocus aria-label="Close exploded view" id="split-close">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg>
        </button>
      </div>
      <div class="split-body">
        <div class="split-stage">
          <svg class="guides" aria-hidden="true"></svg>
          <span class="sr" id="split-help">Drag or use the arrow keys to rotate. Home restores the front angle. Adjust the spread or highlight a group below.</span>
        </div>
        <div class="split-index">
          <h3>Highlight a group</h3>
          <div class="group-list"></div>
        </div>
      </div>
      <div class="split-controls">
        <button type="button" id="split-toggle">Reassemble</button>
        <label for="spread">Spread</label>
        <input id="spread" type="range" min="0" max="100" value="0">
        <div class="split-orbit">
          <button type="button" class="icon" aria-label="Rotate study left" data-turn="-1"><svg class="flip" aria-hidden="true"><use href="#arrow"/></svg></button>
          <button type="button" class="icon" aria-label="Reset viewing angle" data-turn="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button>
          <button type="button" class="icon" aria-label="Rotate study right" data-turn="1"><svg aria-hidden="true"><use href="#arrow"/></svg></button>
        </div>
      </div>
      <p id="split-note">Illustrative spacing only. Attachment points and disassembly order are unconfirmed.</p>
    </dialog>`);
})();
