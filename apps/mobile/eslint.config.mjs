import { globalIgnores } from "eslint/config";
import expoConfig from "eslint-config-expo/flat.js";

export default [...expoConfig, globalIgnores(["dist/**", ".expo/**", "node_modules/**"])];
