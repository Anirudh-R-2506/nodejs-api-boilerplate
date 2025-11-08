module.exports = {
  apps: [
    {
      name: "api.xam",
      script: "src/index.js",
      instances: "max",
      // exec_mode: "cluster",
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
      node_args: ["--max_old_space_size=1000"],
    },
  ],
};
