# Dev container for my-gym-tracker (audit finding 17, skill «projekt-umgebung-aufsetzen» step 3).
# Node: current LTS, same as `engines` in package.json and the CI.
ARG NODE_VERSION=26
FROM node:${NODE_VERSION}-bookworm
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates gnupg jq less ripgrep openssh-client postgresql-client && rm -rf /var/lib/apt/lists/*
RUN mkdir -p -m 755 /etc/apt/keyrings \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update && apt-get install -y --no-install-recommends gh && rm -rf /var/lib/apt/lists/*
RUN npm install -g vercel
# System libraries for Playwright's Chromium (browser checks, see CLAUDE.md).
# Must match "playwright" in package.json; bump both together.
ARG PLAYWRIGHT_VERSION=1.65.1
RUN npx -y playwright@${PLAYWRIGHT_VERSION} install-deps chromium && rm -rf /var/lib/apt/lists/*
# Claude Code; the download is retried because it is the slow, flaky step.
RUN printf 'http1.1\nretry = 5\nretry-delay = 5\nretry-all-errors\nconnect-timeout = 30\n' > /root/.curlrc \
 && curl -fsSL https://claude.ai/install.sh | bash \
 && rm -f /root/.curlrc
ENV PATH="/root/.local/bin:${PATH}"
ENV IS_SANDBOX=1
WORKDIR /projekt
CMD ["sleep", "infinity"]
