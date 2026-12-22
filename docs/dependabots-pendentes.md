O merge direto dos dependabots/release foi barrado pela branch protection:
- 'CI Gate' (required status check) fica em queued sem runner.
- Bypass de ruleset nao funciona em PR de autor bot dependabot[bot].
Seguir o fluxo normal: destravar runner do CI e entao mergear cada PR.
