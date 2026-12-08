---
title: Docker in the terminal
summary: Images vs containers, running and inspecting containers, ports, volumes and environment variables, building your own image with a Dockerfile, and when Compose takes over.
nodes: Container Runtime | Docker
---

A container is an isolated process on your own kernel: its own filesystem, network address and process tree, constrained by the cgroups and namespaces from the previous lesson. **Docker** is the tool that makes them easy to build, run and share. Install the engine on Debian/Ubuntu (the `docker.io` apt package is fine for learning):

```bash
sudo apt install docker.io
sudo usermod -aG docker $USER   # log out and back in, to run docker without sudo
docker --version
```

## Images vs containers

Keep the vocabulary straight and everything else follows:

| Term | What it is | Analogy |
|---|---|---|
| **Image** | Read-only template: filesystem snapshot + metadata | An installer ISO |
| **Container** | A running (or stopped) process created from an image | An installed machine |
| **Registry** | Where images live; Docker Hub by default | An app store for images |

One image can spawn a hundred containers, each with its own writable layer on top of the image's read-only layers. When the container is deleted, its writable layer goes with it — which is why data needs **volumes** (below).

## Running containers

The core command is `docker run`. This starts a web server:

```bash
docker run -d --name web -p 8080:80 nginx
docker ps
```

```text
CONTAINER ID   IMAGE   COMMAND                 CREATED         STATUS         PORTS                  NAMES
9f2c1a7b3e88   nginx   "/docker-entrypoint.…"  4 seconds ago   Up 3 seconds   0.0.0.0:8080->80/tcp   web
```

Flag by flag: `-d` runs in the background (detached), `--name web` gives a stable name, and `-p 8080:80` publishes port 80 *inside* the container on port 8080 *of the host*. Visit `http://localhost:8080` and you get nginx's welcome page. Without `-p`, the port is unreachable from outside — containers live on their own network. Other essential flags:

- `-e KEY=value` sets an environment variable inside the container: `-e POSTGRES_PASSWORD=secret`.
- `-v host:container` mounts a host directory or named volume into the container.
- `--rm` deletes the container as soon as it exits — good for one-shot commands.
- `-it` gives an interactive terminal: `docker run -it ubuntu bash`.

The lifecycle commands:

```bash
docker stop web          # graceful stop (SIGTERM, then SIGKILL)
docker start web         # restart the same container
docker rm web            # delete it (must be stopped, or use -f)
docker ps -a             # show stopped containers too
docker logs -f web       # follow the container's stdout/stderr
docker exec -it web bash # shell into the *running* container
```

`docker logs` shows what the process inside printed — your first stop when a container exits immediately. `docker exec` is how you poke around a live container; anything you change there vanishes when the container is removed.

## Managing images

Images are pulled from Docker Hub (or another registry) and stack up fast:

```bash
docker images           # list local images
docker pull debian:12   # fetch (or update) an image; the tag defaults to latest
docker rmi debian:12    # delete an image
docker system df        # how much disk Docker is using
```

```text
REPOSITORY   TAG       IMAGE ID       CREATED         SIZE
nginx        latest    a72860cb95fd   2 weeks ago     188MB
debian       12        4e83529a3b3c   3 weeks ago     117MB
```

An image **tag** selects a version: `nginx:1.27` pins a specific release, plain `nginx` means `nginx:latest`, which quietly changes under you — in anything real, pin the tag.

## Building an image with a Dockerfile

A **Dockerfile** is a recipe that turns a directory (the *build context*) into an image. Try it:

```bash
mkdir hello-app && cd hello-app
printf '<h1>hello from docker</h1>\n' > index.html
cat > Dockerfile <<'EOF'
FROM nginx:1.27
COPY index.html /usr/share/nginx/html/index.html
EOF
docker build -t hello-web:1.0 .
docker run -d --name hello -p 8081:80 hello-web:1.0
curl -s http://localhost:8081
```

which prints:

```text
<h1>hello from docker</h1>
```

The essential instructions: `FROM` names the base image, `COPY`/`ADD` put files from the context into the image, `RUN` executes a command at build time (install packages, compile), `ENV` sets a default environment variable, `EXPOSE` documents a port, and `CMD`/`ENTRYPOINT` say what runs when a container starts. Each instruction creates a cached layer; put rarely-changing steps (`RUN apt update && apt install ...`) before frequently-changing ones (`COPY . .`) so rebuilds stay fast. Real images end with `CMD ["python", "app.py"]`-style lines and get pushed to a registry with `docker tag` and `docker push` so other machines can run them.

:::note
Real deployments rarely stop at one container: an app needs a database, both need volumes, all need ports and env vars. **Docker Compose** defines that stack in one `docker-compose.yml`, then `docker compose up` starts everything and `docker compose down` removes it. Containers in the same file reach each other by service name (`db:5432`) over an automatic network. Multi-container is a YAML problem, not a long `docker run` command.
:::

## Exercise: run and inspect a container

Start a throwaway nginx that serves a page from a host directory, then prove it works without a browser.

```bash exercise
mkdir -p /tmp/site && printf '<h1>it works</h1>\n' > /tmp/site/index.html
docker run -d --name test-web -p 8082:80 -v /tmp/site:/usr/share/nginx/html:ro nginx
# verify with curl, find the container's logs, then clean everything up
```

```bash solution
mkdir -p /tmp/site && printf '<h1>it works</h1>\n' > /tmp/site/index.html
docker run -d --name test-web -p 8082:80 -v /tmp/site:/usr/share/nginx/html:ro nginx
curl -s http://localhost:8082
docker logs test-web
docker stop test-web && docker rm test-web
```

:::quiz
? What is the difference between an image and a container?
- An image runs on ARM, a container on x86
- A container stores data permanently, an image is temporary
+ An image is a read-only template; a container is a running (or stopped) process built from it
- They are the same thing with different names
> Images are immutable templates; each container is an instance with its own writable layer and process.

? What does `-p 8080:80` do in `docker run`?
- Copies port 8080 to 80 inside the container
- Opens ports 8080 through 80
+ Publishes the container's port 80 on host port 8080
- Exposes port 8080 to other containers only
> The host port comes first, the container port second; without -p the port stays internal.

? Why does data in a container's filesystem disappear when you `docker rm` it?
- Docker deletes all files on stop
+ The container's writable layer is deleted with the container
- Volumes are read-only
- rm follows symlinks into the image
> Anything not in a volume or bind mount lives in the container's ephemeral writable layer.

? What does `FROM nginx:1.27` mean in a Dockerfile?
- Run nginx version 1.27 as the container's process
+ Start building on top of the nginx 1.27 base image
- Download the nginx source code
- Pin the host's kernel to 1.27
> Every Dockerfile starts FROM an existing image and adds layers on top of it.
:::

:::checklist
- I can explain the image/container/registry relationship
- I can run a container detached with `--name`, `-p`, `-e` and `-v`
- I can inspect a container with `docker ps`, `docker logs` and `docker exec`
- I can pull, list and remove images, and explain why tags matter
- I can build a small image from a Dockerfile and know what `FROM`, `COPY`, `RUN` and `CMD` do
:::
