FROM node:22-alpine
WORKDIR /tool
COPY index.mjs cli.mjs ./
USER node
ENTRYPOINT ["node", "/tool/cli.mjs"]
CMD ["help"]
