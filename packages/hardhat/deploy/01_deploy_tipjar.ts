import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { Contract } from "ethers";

const deployTipJar: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  console.log("Deployer address:", deployer);

  const deployment = await deploy("TipJar", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });

  console.log("Deployed TipJar address:", deployment.address);

  const tipjar = await hre.ethers.getContract<Contract>("TipJar", deployer);

  console.log("Owner:", await tipjar.owner());
};

export default deployTipJar;

deployTipJar.tags = ["TipJar"];
