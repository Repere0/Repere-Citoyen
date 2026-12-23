#!/bin/bash
# Installe un navigateur de test sur le runner, en 8 minutes au plus par essai, deux essais (23/12/2026 : fige 33 min).
# Entre les deux, l'installation systeme (apt, lancee par sudo) est arretee : sinon elle garde son verrou, et le second
# essai echoue aussitot (vu sur #234).
for essai in 1 2; do
  timeout -k 10 "${DELAI:-480}" npx playwright install --with-deps "$1" && exit 0
  echo "::warning::navigateur $1 : essai $essai interrompu ou en echec"
  sudo pkill -x apt-get; for _ in $(seq 1 15); do pgrep -x apt-get >/dev/null || break; sleep 1; done
  sudo pkill -9 -x apt-get; sudo dpkg --configure -a
done
exit 1
