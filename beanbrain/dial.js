// A small model of dialling in. Without it, the page shows three brews that were already made.
{
	const dial = document.querySelector('.dial');
	const [scale, grind, says, pull, list] = ['.scale g', '.grind', '.says', '.pull', 'ol'].map((s) => dial.querySelector(s));
	const steps = [...dial.querySelectorAll('.step')];
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	const text = dial.dataset;
	const GOAL = 25;
	const TOLERANCE = 2;
	const [MIN, MAX] = [11, 21];
	const round = (n) => Math.round(n * 10) / 10;
	const num = (n) => new Intl.NumberFormat(document.documentElement.lang).format(n);
	const limit = (n) => Math.min(MAX, Math.max(MIN, round(n)));

	let value = 16.6; // what is set
	let shown = value; // where the scale is while it turns
	let ideal, reacts, brews, turning;

	function draw() {
		const middle = Math.round(shown * 10);
		let marks = '';
		for (let n = middle - 11; n <= middle + 11; n++) {
			const angle = (n - shown * 10) * 4;
			const main = n % 5 === 0;
			marks += `<g transform="rotate(${angle})" opacity="${Math.max(0, 1 - (angle / 40) ** 2)}">
				<line y1="-210" y2="${main ? -192 : -200}"${main ? ' class="main"' : ''} />${main ? `<text y="-174">${num(n / 10)}</text>` : ''}</g>`;
		}
		scale.innerHTML = marks;
	}

	function set(next) {
		value = limit(next);
		const [whole, part] = num(value).split(/(?=[.,])/);
		grind.innerHTML = part ? `${whole}<small>${part}</small>` : whole;
		cancelAnimationFrame(turning);
		const from = shown;
		const start = performance.now();
		const time = calm.matches ? 0 : Math.min(900, 240 + Math.abs(value - from) * 600);
		const turn = (now) => {
			const share = time ? Math.min(1, Math.max(0, (now - start) / time)) : 1;
			shown = from + (value - from) * (1 - (1 - share) ** 3);
			draw();
			if (share < 1) turning = requestAnimationFrame(turn);
		};
		turn(start);
	}

	const say = (words, seconds, next) => (says.textContent = words.replace('{s}', seconds).replace('{n}', num(next ?? 0)));

	/** There are always three rows, so the page does not jump. */
	function emptyRow() {
		const row = document.createElement('li');
		row.className = 'empty';
		row.innerHTML = '<b>–</b><span class="track"></span><span></span>';
		return row;
	}

	function log({ setting, seconds }) {
		const row = emptyRow();
		row.className = '';
		row.firstChild.textContent = num(setting);
		row.children[1].innerHTML = '<i></i>';
		list.prepend(row);
		list.lastChild.remove();
		return (now) => {
			row.querySelector('i').style.left = `${Math.min(98, now * 2)}%`;
			row.lastChild.textContent = `${Math.round(now)} ${text.seconds}`;
		};
	}

	/** What to set next: from two different brews if there are, else a careful step. */
	function advise() {
		const last = brews.at(-1);
		const other = brews.findLast((b) => b.setting !== last.setting);
		const slope = other && (last.seconds - other.seconds) / (last.setting - other.setting);
		const off = last.seconds - GOAL;
		const step = slope < 0 ? -off / slope : Math.sign(off) * (Math.abs(off) > 8 ? 1 : 0.5);
		return limit(last.setting + (Math.sign(off) * Math.max(0.1, Math.min(2, Math.abs(step)))));
	}

	function newCoffee() {
		ideal = round(14 + Math.random() * 4);
		reacts = 6 + Math.random() * 3; // seconds for each whole number of the scale
		brews = [];
		list.replaceChildren(emptyRow(), emptyRow(), emptyRow());
		pull.textContent = text.pull;
		set(ideal + (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.6));
		say(text.start);
	}

	function brew() {
		const brewed = { setting: value, seconds: Math.max(5, Math.round(GOAL + (ideal - value) * reacts)) };
		brews.push(brewed);
		const show = log(brewed);
		const buttons = [pull, ...steps];
		buttons.forEach((b) => (b.disabled = true));
		says.textContent = '';
		const start = performance.now();
		const time = calm.matches ? 0 : 1400;
		const run = (now) => {
			const share = time ? Math.min(1, Math.max(0, (now - start) / time)) : 1;
			show(brewed.seconds * share);
			if (share < 1) return requestAnimationFrame(run);
			buttons.forEach((b) => (b.disabled = false));
			pull.focus({ preventScroll: true });
			const off = brewed.seconds - GOAL;
			if (Math.abs(off) <= TOLERANCE) {
				say(text.found, brewed.seconds);
				pull.textContent = text.again;
				brews.done = true;
			} else {
				const next = advise();
				say(off > 0 ? text.slow : text.fast, brewed.seconds, next);
				set(next);
			}
		};
		run(start);
	}

	pull.addEventListener('click', () => (brews.done ? newCoffee() : brew()));
	steps.forEach((button, i) =>
		button.addEventListener('click', () => {
			set(value + (i ? 0.1 : -0.1));
			if (brews.done) {
				brews.done = false;
				pull.textContent = text.pull;
			}
		})
	);
	[pull, ...steps].forEach((b) => (b.hidden = false));
	scale.parentNode.removeAttribute('hidden');
	newCoffee();
}
