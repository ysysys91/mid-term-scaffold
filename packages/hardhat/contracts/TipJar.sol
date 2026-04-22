// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

contract TipJar {
    address public owner;

    mapping(address => uint256) public tips;

    event TipReceived(address indexed tipper, uint256 amount);
    event TipWithdrawn(address indexed owner, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can call this function.");
        _;
    }

    function tip() public payable {
        require(msg.value > 0, "You must send a tip to use this function.");
        tips[msg.sender] += msg.value;
        emit TipReceived(msg.sender, msg.value);
    }

    function withdrawTips() public onlyOwner {
        uint256 contractBalance = address(this).balance;
        require(contractBalance > 0, "There are no tips to withdraw.");

        (bool success, ) = payable(owner).call{value: contractBalance}("");
        require(success, "Transfer failed.");

        emit TipWithdrawn(owner, contractBalance);
    }

    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }

    function getTipAmount(address user) public view returns (uint256) {
        return tips[user];
    }

    function getMyTips() public view returns (uint256) {
        return tips[msg.sender];
    }
}