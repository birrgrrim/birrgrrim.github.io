// Plays the way from a bank statement to records. Without it, the final state is simply shown.
{
	const flow = document.querySelector('.flow');
	const bank = [...flow.querySelectorAll('.bank li')];
	const drafts = [...flow.querySelectorAll('.drafts li')];
	const button = flow.querySelector('button');
	const status = flow.querySelector('[role=status]');
	const wait = (ms) => new Promise((done) => setTimeout(done, ms));
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	let busy = false;

	const say = (key) => (status.textContent = flow.dataset[key]);

	async function play() {
		if (busy) return;
		busy = true;
		flow.classList.add('playing');
		drafts.forEach((row) => row.classList.remove('in', 'done'));
		say('reading');
		await wait(600);
		for (const [i, row] of bank.entries()) {
			row.classList.add('read');
			await wait(450);
			drafts[i].classList.add('in');
			await wait(450);
			row.classList.remove('read');
		}
		say('waiting');
		await wait(1300);
		button.classList.add('press');
		await wait(200);
		button.classList.remove('press');
		for (const row of drafts) {
			row.classList.add('done');
			await wait(160);
		}
		say('recorded');
		flow.classList.remove('playing');
		busy = false;
	}

	button.addEventListener('click', () => { if (!calm.matches) play(); });
	if (!calm.matches) {
		const seen = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				seen.disconnect();
				play();
			}
		}, { threshold: 0.4 });
		seen.observe(flow);
	}
}
