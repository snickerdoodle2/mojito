{
  description = "Mojito";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-25.05";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = {
    self,
    nixpkgs,
    flake-utils,
  }:
    flake-utils.lib.eachDefaultSystem (system: let
      pkgs = import nixpkgs {
        inherit system;
      };
    in
      with pkgs; {
        devShells.default = mkShell {
          buildInputs = with pkgs; [
            bun
            typescript-language-server
            vscode-langservers-extracted
          ];
        };
      });
}
