
/* TIKTAKBOOST — MIA-01
   Animation légère des lèvres sans WebGL */

function mountPortrait(surface) {
    const host = surface.querySelector('.portrait');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx || !host) return;

    const img = new Image();
    let frame = 0;
    let last = 0;

    function draw(now) {
        frame = 0;

        const talking =
            surface.classList.contains('speaking')
            && !document.hidden;

        if (now - last >= 40 || !talking) {
            last = now;

            const w = canvas.width;
            const h = canvas.height;

            ctx.drawImage(img, 0, 0, w, h);

            if (talking) {
                const elapsed = Math.max(
                    0,
                    (now - (wordTime || voiceStart)) / 1000
                );

                const word = currentUtterance
                    ? currentUtterance.text
                        .slice(currentUtterance.miaIndex || 0)
                        .split(/\s/)[0]
                    : '';

                const letter = word[
                    Math.floor(elapsed * 12)
                    % Math.max(1, word.length)
                ] || 'a';

                const openness = /[bmp]/i.test(letter)
                    ? 0.12
                    : /[aoéèê]/i.test(letter)
                    ? 1
                    : 0.55;

                const jaw = openness
                    * Math.abs(Math.sin(elapsed * 15))
                    * h * 0.008;

                ctx.save();
                ctx.translate(w * 0.465, h * 0.315);
                ctx.rotate(0.22);

                ctx.beginPath();
                ctx.ellipse(
                    0, 0,
                    w * 0.048,
                    Math.max(0.3, jaw * 0.45),
                    0, 0, Math.PI * 2
                );

                ctx.fillStyle = 'rgba(49,17,20,0.78)';
                ctx.fill();
                ctx.restore();
            }
        }

        if (talking) {
            frame = requestAnimationFrame(draw);
        }
    }

    function refresh() {
        cancelAnimationFrame(frame);

        if (img.complete && img.naturalWidth) {
            draw(performance.now());
        }
    }

    img.onload = () => {
        canvas.width = Math.min(800, img.naturalWidth);

        canvas.height = Math.round(
            canvas.width * img.naturalHeight
            / img.naturalWidth
        );

        host.replaceChildren(canvas);

        new MutationObserver(refresh).observe(surface, {
            attributes: true,
            attributeFilter: ['class']
        });

        document.addEventListener(
            'visibilitychange', refresh
        );

        refresh();
    };

    img.src = 'portrait.webp';
}

  }
  function resume(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
  portrait.onload=()=>{
    canvas.width=800; canvas.height=1000; gl.viewport(0,0,800,1000);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,portrait);
    surface.querySelector('.portrait').replaceChildren(canvas);
    document.addEventListener('visibilitychange',resume); reduced.addEventListener('change',resume); resume();
  };
  portrait.src='portrait.webp';
}
