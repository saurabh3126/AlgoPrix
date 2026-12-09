# Local Judge0 environment — prerequisites pending

Prepared for Algonix local development. Nothing in this directory proves that a compiler is running. WSL and Docker were unavailable during preparation; WSL installation attempts from the non-administrator agent session failed. No paid service was provisioned and the application .env has not been redirected to an unavailable runner.

## Windows prerequisite

Open PowerShell as Administrator and run:

```powershell
wsl --install -d Ubuntu-22.04
```

Restart Windows if requested, launch Ubuntu and complete its initial Linux user setup. Then check `wsl --status` and `wsl --list --verbose`. Hardware virtualization must be enabled. Docker installation and runner compatibility checks follow once Linux is available.

Important: WSL alone is not a guarantee of Judge0 compatibility. The official Judge0 1.13.1 instructions recommend Ubuntu 22.04 with cgroup v1. Modern Docker Desktop/WSL commonly uses cgroup v2. Do not weaken isolation or disable cgroups to get a superficial successful startup. If the Docker daemon cannot supply the required environment, use a dedicated compatible Ubuntu Linux VM. Do not blindly apply GRUB commands inside WSL; it does not use the normal Ubuntu boot flow.

## Preparation after prerequisites

From the project directory run `node scripts/prepare-local-compiler.js`. It checks Linux/cgroup v1 and Compose, generates separate random secrets if needed, and preserves existing secrets. It does not launch containers or modify the app .env.

The provided compose file follows the official service layout with localhost-only API publishing and explicit image tags. Judge0 server/workers require privileged containers in the documented deployment. Run them in a dedicated development Linux environment; do not mount application source, Docker socket or personal directories into the runner. PostgreSQL and Redis have no published ports. This PostgreSQL is Judge0's internal submission store; MongoDB Atlas remains Algonix's application database.

Once compatibility is verified, run `docker compose -f infra/judge0/compose.yaml up -d db redis`, wait until they are ready, then start `server workers` with the same compose file. Verify actual startup logs, authentication and sandbox limits. These compose files have not been Docker-validated here because Docker is not installed.

After the runner is reachable, set the app's JUDGE0_URL to `http://127.0.0.1:2358` and copy AUTHN_TOKEN from the private judge0.conf into JUDGE0_AUTH_TOKEN in the app .env, without printing it. Clear RAPIDAPI_KEY and RAPIDAPI_HOST. Keep MongoDB settings unchanged. For a Linux VM, establish a localhost-only forwarded port rather than exposing an unauthenticated runner. Dockerized web deployments need their own reachable private runner address.

Run `npm run compiler:check`, then `npm run compiler:smoke`; the latter must actually execute C++, Java, Python and JavaScript. Only then restart Algonix and verify Run Code from the signed-in website. Follow with timeout, excessive output, networking and memory tests before any wider use.

## Sources

- Microsoft WSL installation: https://learn.microsoft.com/en-us/windows/wsl/install
- Judge0 1.13.1 release and host requirements: https://github.com/judge0/judge0/releases/tag/v1.13.1
- Upstream compose: https://github.com/judge0/judge0/blob/v1.13.1/docker-compose.yml
- Upstream configuration: https://github.com/judge0/judge0/blob/v1.13.1/judge0.conf

Judge0 software is open source. Local operation still uses your machine's resources; public hosting, availability and maintenance are separate concerns. This is not a production deployment certification.
