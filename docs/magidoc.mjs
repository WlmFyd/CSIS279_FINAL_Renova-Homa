export default {
  introspection: {
    type: "sdl",
    paths: ["../backend/src/schema.gql"],
  },
  website: {
    template: "skeleton-multi-page",
    output: "./site",
    options: {
      appTitle: "Renova: Homa GraphQL API",
    },
  },
};
