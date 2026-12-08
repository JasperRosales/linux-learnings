---
title: Running containers with Docker
summary: Images vs containers, docker run with ports volumes and env vars, managing ps stop rm logs exec, writing a Dockerfile, and when docker compose takes over.
nodes: Container Runtime | Docker
---

A container is a process (or few) on your own kernel, isolated with **namespaces** (its own view of files, network, PIDs) and limited by **cgroups** (the previous lesson). **Docker** packages that into two concepts: an **image** is a frozen filesystem template; a **container** is a running instance of one — a few hundred MB holding an application and its dependencies, starting in milliseconds.

## docker run: the one command that matters

```bash
docker run --rm -d -p 8080:80 --name web -v "$PWD/site:/usr/share/nginx/html:ro" nginx:1.27
```

which prints:

```text
Unable to find image 'nginx:1.27' locally
1.27: Pulling from library/nginx
Digest: sha256:c15a1f7...  Status: Downloaded newer image for nginx:1.27
a3f9c2e81b47
```

Docker pulled the image (it downloads only when missing), then started a container from it. The flags: `--rm` delete the container when it stops; `-d` detached, in the background; `-p 8080:80` publish — host port 8080 forwards to container port 80, so `curl -s http://localhost:8080 | head -3` shows nginx answering; `--name web` a memorable name instead of a random one; `-v host:container` **bind mount** your `site/` into the container (`:ro` makes it read-only) — edit files on the host and the container serves them instantly. Add `-e KEY=value` to inject environment variables, and `-it` instead of `-d` for an interactive terminal. Check your work:

```bash
docker ps
```

which prints:

```text
CONTAINER ID   IMAGE        STATUS         PORTS                  NAMES
a3f9c2e81b47   nginx:1.27   Up 5 seconds   0.0.0.0:8080->80/tcp   web
```

## Managing containers

Containers are cheap and disposable — the intended lifecycle is: run, use, throw away, re-run from the image. The everyday commands:

| Command | What it does |
|---|---|
| `docker ps -a` | all containers, including stopped ones |
| `docker stop web` | send SIGTERM, then SIGKILL after a grace period |
| `docker rm web` | delete a stopped container |
| `docker logs -f web` | stream the container's stdout/stderr |
| `docker exec -it web bash` | open a shell *inside* the running container |
| `docker inspect web` | full metadata as JSON — IPs, mounts, env |

The id prefix is enough for most commands: `docker logs a3f9c2` works. For images: `docker images` lists what is downloaded, `docker pull debian:12` fetches without running, `docker rmi nginx:1.27` deletes one, and `docker system df` shows how much disk Docker holds (`docker system prune` reclaims it).

## Dockerfile: building your own image

A **Dockerfile** is a recipe for an image. Each instruction adds a layer, and layers are cached — so order matters: put things that change often (your code) *after* things that rarely change (dependencies):

```dockerfile
FROM debian:12
RUN apt-get update && apt-get install -y --no-install-recommends python3
WORKDIR /app
COPY app.py .
CMD ["python3", "app.py"]
```

Build and run it: `docker build -t myapp:1.0 .` then `docker run --rm -p 5000:5000 myapp:1.0`. `FROM` picks the base image, `RUN` executes a command *at build time* (baked into the image), `COPY` brings in files, `WORKDIR` sets the working directory, and `CMD` is what runs when a container starts — note the exec-array form `["python3", "app.py"]`, which runs python directly instead of through a shell. Rebuilding with unchanged layers is nearly instant thanks to the cache. When an app needs several containers — web + database + cache — writing every `docker run` flag gets tedious; **docker compose** describes them in one `compose.yaml` (`services:` with `image:`/`build:`/`ports:`/`volumes:`) and starts them all with `docker compose up -d`.

## Exercise: serve a directory from nginx

Run nginx with your `/tmp/www` directory mounted read-only into the container, on host port 8080, removed automatically when it stops.

```bash exercise
mkdir -p /tmp/www && echo "hello from asper" > /tmp/www/index.html
docker run ____ -p ____:80 -v /tmp/www:/usr/share/nginx/html:____ nginx:1.27
curl -s http://localhost:____
```

```bash solution
mkdir -p /tmp/www && echo "hello from asper" > /tmp/www/index.html
docker run --rm -d -p 8080:80 -v /tmp/www:/usr/share/nginx/html:ro --name web nginx:1.27
curl -s http://localhost:8080
```

:::quiz
? What is the difference between an image and a container?
- An image runs, a container is stored on disk
+ An image is a frozen filesystem template; a container is a running instance of it
- Images are only for Debian, containers for other distros
- Containers hold the kernel, images hold applications
> The image is the template; every `docker run` starts a container from it, and the image never changes.

? What does `-p 8080:80` do?
- Sets the container's CPU weight
+ Forwards host port 8080 to container port 80
- Publishes container port 8080 on host port 80
- Opens port 8080 on the Docker daemon
> The format is `host:container`, so requests to localhost:8080 reach port 80 inside.

? Which command gives you a shell inside a *running* container?
- `docker run -it web bash`
- `docker attach image web`
+ `docker exec -it web bash`
- `docker ssh web`
> `exec` runs a new process in the existing container; `run` would start a second container.
:::

:::checklist
- I can explain images vs containers and what namespaces/cgroups isolate
- I can run a container with `docker run` using `-d -p -v -e --rm`
- I can manage containers with `ps stop rm logs exec`
- I can read a Dockerfile and explain FROM, RUN, COPY and CMD
:::
