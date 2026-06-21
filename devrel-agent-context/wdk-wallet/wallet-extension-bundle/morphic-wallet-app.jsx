// Morphic multichain wallet — design canvas host

const W = 360;
const H = 600;

function App() {
  return (
    <DesignCanvas
      title="BCH Intents — Wallet Extension v2"
      subtitle="Morphic · multichain · 360 × 600 popup · ETH · BCH · SOL · BTC from one seed"
    >
      <DCSection
        id="onboarding"
        title="Onboarding"
        subtitle="One seed derives four chains"
      >
        <DCArtboard id="welcome" label="01 · Welcome" width={W} height={H}>
          <MScreenWelcome />
        </DCArtboard>
        <DCArtboard id="seed-hidden" label="02a · Seed (hidden)" width={W} height={H}>
          <MScreenSeed revealed={false} />
        </DCArtboard>
        <DCArtboard id="seed-shown" label="02b · Seed (revealed)" width={W} height={H}>
          <MScreenSeed revealed />
        </DCArtboard>
        <DCArtboard id="password" label="03 · Password" width={W} height={H}>
          <MScreenPassword />
        </DCArtboard>
        <DCArtboard id="unlock" label="04 · Unlock" width={W} height={H}>
          <MScreenUnlock />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="multichain"
        title="Multichain Wallet"
        subtitle="Home, addresses, send, receive, activity — all four chains seamlessly displayed"
      >
        <DCArtboard id="home" label="05 · Home (Multichain)" width={W} height={H}>
          <MScreenHome />
        </DCArtboard>
        <DCArtboard id="addresses" label="06 · All Addresses" width={W} height={H}>
          <MScreenAddresses />
        </DCArtboard>
        <DCArtboard id="send" label="07 · Send" width={W} height={H}>
          <MScreenSend />
        </DCArtboard>
        <DCArtboard id="receive" label="08 · Receive (Chain switcher)" width={W} height={H}>
          <MScreenReceive />
        </DCArtboard>
        <DCArtboard id="activity" label="09 · Activity (Cross-chain)" width={W} height={H}>
          <MScreenActivity />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="approvals"
        title="Dapp Approvals"
        subtitle="Connect & sign — multichain-aware"
      >
        <DCArtboard id="connect" label="10 · Connect Request" width={W} height={H}>
          <MScreenConnect />
        </DCArtboard>
        <DCArtboard id="sign" label="11 · Sign Transaction" width={W} height={H}>
          <MScreenSign />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="settings"
        title="Settings"
        subtitle="Per-chain network toggles, security, connected dapps"
      >
        <DCArtboard id="settings" label="12 · Settings" width={W} height={H}>
          <MScreenSettings />
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
