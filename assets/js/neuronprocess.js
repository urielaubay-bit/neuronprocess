              document.getElementById('contactForm').addEventListener('submit', async (event) => {
                  event.preventDefault();
                  const enteredCaptcha = document.getElementById('captchaInput').value;
                  const actualCaptcha = document.getElementById('captchaText').innerText;

                  if (enteredCaptcha === actualCaptcha) {
                      document.getElementById('captchaResult').innerText = '✅ CAPTCHA Verified!';
                      document.getElementById('captchaResult').style.color = 'green';
                      
                      const formData = {
                        name: document.getElementById('name').value,
                        email: document.getElementById('email').value,
                        message: document.getElementById('message').value,
                      };
                      
                      const form = document.getElementById('contactForm');
                      const loading = form.querySelector('.loading');
                      const sent = form.querySelector('.sent-message');
                      const failed = form.querySelector('.error-message');
                      loading.classList.add('d-block');
                      sent.classList.remove('d-block');
                      failed.classList.remove('d-block');
                      try {
                        const response = await fetch('https://27ievhsom5.execute-api.us-west-2.amazonaws.com/testing/contact', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(formData),
                        });
                        if (!response.ok) throw new Error('HTTP ' + response.status);
                        sent.classList.add('d-block');
                        form.reset();
                        // Counted in GA4 as a lead, so the SEO dashboard can see
                        // contact requests instead of only page views.
                        if (typeof gtag === 'function') {
                          gtag('event', 'generate_lead', { form: 'contact', page: location.pathname });
                        }
                      } catch (err) {
                        // A failed send used to show nothing: the visitor thought it
                        // went through and the lead was lost. Give them a way out.
                        // i18n.js keeps <html lang> in step with the active language.
                        failed.innerText = {
                          es: 'No pudimos enviar tu mensaje. Escríbenos a contact@neuronprocess.com.',
                          ja: '送信できませんでした。contact@neuronprocess.com までご連絡ください。'
                        }[document.documentElement.lang] || 'We could not send your message. Please write to contact@neuronprocess.com.';
                        failed.classList.add('d-block');
                        console.error(err);
                      } finally {
                        loading.classList.remove('d-block');
                      }
                      generateCaptcha();
                   } else {
                      document.getElementById('captchaResult').innerText = '❌ Incorrect CAPTCHA!';
                      document.getElementById('captchaResult').style.color = 'red';
                      generateCaptcha();
                  }
               });
             

            function generateCaptcha() {
              const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
              let captcha = '';
                for (let i = 0; i < 6; i++) {
                    captcha += chars.charAt(Math.floor(Math.random() * chars.length));
                }
              document.getElementById('captchaText').innerText = captcha;
            }
            // Generate an initial CAPTCHA when the page loads
            generateCaptcha();